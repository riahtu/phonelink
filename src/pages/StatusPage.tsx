import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Battery,
  BatteryCharging,
  ChevronRight,
  Download,
  Edit2,
  LogOut,
  Moon,
  Plus,
  RefreshCw,
  Shield,
  Sun,
  Trash2,
} from 'lucide-react';
import { useClient } from '../lib/client';
import { useCellularAudio } from '../lib/audio';
import type { ThemeMode } from '../lib/theme';
import { LANGUAGES, setLang, useLang } from '../lib/i18n';
import { openNativeSettings, setNativeKeepAlive, triggerNativeLogout, useNativeBridge } from '../lib/native';
import type { NumberProfile, SwitchProfileResult } from '../lib/types';
import { formatSwitchResultFeedback, ProfileStatusBadges, SwitchProgress } from '../components/ProfilePicker';
import { canonicalNumber } from '../lib/format';
import { t } from '../lib/i18n';

interface ProfileFormState {
  id: string;
  label: string;
  phoneNumber: string;
  iccid: string;
  slot: string;
  switchTarget: string;
  editingExisting: boolean;
}

const EMPTY_FORM: ProfileFormState = {
  id: '',
  label: '',
  phoneNumber: '',
  iccid: '',
  slot: '',
  switchTarget: '',
  editingExisting: false,
};

function compareVersions(a: string, b: string): number {
  const pa = a.replace(/^v/i, '').split('.').map(n => Number.parseInt(n, 10) || 0);
  const pb = b.replace(/^v/i, '').split('.').map(n => Number.parseInt(n, 10) || 0);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i++) {
    const diff = (pa[i] || 0) - (pb[i] || 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

export function LanguageChips({ lang }: { lang: string }) {
  return (
    <div className="chip-strip" role="radiogroup" aria-label={t('语言')} style={{ flexShrink: 0 }}>
      {LANGUAGES.map(l => (
        <button
          key={l.id}
          type="button"
          role="radio"
          aria-checked={lang === l.id}
          lang={l.html}
          className={`sim-chip ${lang === l.id ? 'sim-chip--selected' : ''}`}
          onClick={() => setLang(l.id)}
        >
          {l.label}
        </button>
      ))}
    </div>
  );
}

export function StatusPage({
  theme,
  onToggleTheme,
}: {
  theme: ThemeMode;
  onToggleTheme: () => void;
}) {
  const { hosts, activeHost, activeHostId, setActiveHostId, activeMedia, wsStatus, username, logout, apiFetch } = useClient();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const audio = useCellularAudio();
  const native = useNativeBridge();
  const lang = useLang();

  const editProfileParam = searchParams.get('editProfile') || '';
  const newProfileParam = searchParams.get('newProfile') === '1';
  const [form, setForm] = useState<ProfileFormState | null>(null);
  const [saving, setSaving] = useState(false);
  const [switchingId, setSwitchingId] = useState('');
  const [confirmSwitchId, setConfirmSwitchId] = useState('');
  const [feedback, setFeedback] = useState<{ tone: 'ok' | 'warn' | 'danger' | 'neutral'; text: string; profileId?: string } | null>(null);
  const [apkInfo, setApkInfo] = useState<{
    available: boolean;
    version: string;
    filename: string;
    size: number;
    updatedAt: number | null;
  } | null>(null);
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [updateMessage, setUpdateMessage] = useState('');
  const [pendingUpdate, setPendingUpdate] = useState<{
    version: string;
    filename: string;
    size: number;
    updatedAt: number | null;
  } | null>(null);

  useEffect(() => {
    let active = true;
    void apiFetch<{ available: boolean; version: string; filename: string; size: number; updatedAt: number | null }>(
      '/api/client/apk/info'
    )
      .then(data => {
        if (active) setApkInfo(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [apiFetch]);

  const hasNewerVersion = Boolean(
    native.isNative &&
      apkInfo?.available &&
      apkInfo.version &&
      (!native.versionName || compareVersions(apkInfo.version, native.versionName) > 0)
  );

  const handleCheckUpdate = async () => {
    if (checkingUpdate) return;
    setCheckingUpdate(true);
    setUpdateMessage('');
    try {
      const data = await apiFetch<{
        available: boolean;
        version: string;
        filename: string;
        size: number;
        updatedAt: number | null;
      }>('/api/client/apk/info');
      setApkInfo(data);
      if (!data.available) {
        setUpdateMessage(t('服务端暂未构建客户端安装包'));
        return;
      }
      if (!native.versionName || !data.version || compareVersions(data.version, native.versionName) > 0) {
        setPendingUpdate({
          version: data.version,
          filename: data.filename || 'phonelink-client.apk',
          size: data.size,
          updatedAt: data.updatedAt,
        });
      } else {
        setUpdateMessage(t('当前已是最新版本 v{0}', native.versionName));
      }
    } catch (err) {
      setUpdateMessage(err instanceof Error ? err.message : t('检查更新失败'));
    } finally {
      setCheckingUpdate(false);
    }
  };

  const triggerApkDownload = (filename: string) => {
    const a = document.createElement('a');
    a.href = '/api/client/apk';
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const profiles = activeHost?.profiles ?? [];
  const capture = audio.capture ?? activeMedia.diagnostics?.capture ?? null;

  // Sync full-screen profile editor with URL history so Android system Back returns to /status
  useEffect(() => {
    if (newProfileParam) {
      setForm(cur => (cur && !cur.editingExisting ? cur : { ...EMPTY_FORM }));
      return;
    }
    if (editProfileParam) {
      const target = profiles.find(p => p.id === editProfileParam);
      if (target) {
        setForm(cur =>
          cur && cur.editingExisting && cur.id === target.id
            ? cur
            : {
                id: target.id,
                label: target.label,
                phoneNumber: target.boundNumber || target.phoneNumber,
                iccid: target.iccid,
                slot: target.slot != null ? String(target.slot) : '',
                switchTarget: target.switchTarget,
                editingExisting: true,
              }
        );
      }
      return;
    }
    setForm(null);
  }, [newProfileParam, editProfileParam, profiles]);

  const closeEditor = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      const next = new URLSearchParams(searchParams);
      next.delete('editProfile');
      next.delete('newProfile');
      setSearchParams(next, { replace: true });
    }
  };

  const openEdit = (p: NumberProfile) => {
    setFeedback(null);
    const next = new URLSearchParams(searchParams);
    next.set('editProfile', p.id);
    next.delete('newProfile');
    setSearchParams(next);
  };

  const openNew = () => {
    setFeedback(null);
    const next = new URLSearchParams(searchParams);
    next.set('newProfile', '1');
    next.delete('editProfile');
    setSearchParams(next);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form || !activeHostId || saving) return;
    const cleanId = form.id.trim().toLowerCase();
    if (!cleanId) {
      setFeedback({ tone: 'warn', text: t('请填写稳定的配置 ID（例如 voxi / dito2）') });
      return;
    }
    setSaving(true);
    setFeedback(null);
    try {
      await apiFetch(`/api/hosts/${encodeURIComponent(activeHostId)}/profiles/${encodeURIComponent(cleanId)}`, {
        method: 'PUT',
        body: JSON.stringify({
          label: form.label.trim(),
          phoneNumber: form.phoneNumber.trim(),
          iccid: form.iccid.trim(),
          slot: form.slot === '' ? null : Number(form.slot),
          switchTarget: form.switchTarget.trim(),
        }),
      });
      closeEditor();
      setFeedback({ tone: 'ok', text: t('已保存号码绑定 {0}', cleanId) });
    } catch (err) {
      setFeedback({ tone: 'danger', text: err instanceof Error ? err.message : String(err) });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (profileId: string) => {
    if (!activeHostId) return;
    setFeedback(null);
    try {
      await apiFetch(`/api/hosts/${encodeURIComponent(activeHostId)}/profiles/${encodeURIComponent(profileId)}`, {
        method: 'DELETE',
      });
      setFeedback({ tone: 'ok', text: t('已移除人工绑定 {0}', profileId) });
    } catch (err) {
      setFeedback({ tone: 'danger', text: err instanceof Error ? err.message : String(err) });
    }
  };

  const handleSwitch = async (profile: NumberProfile) => {
    if (!activeHostId || switchingId) return;
    if (confirmSwitchId !== profile.id) {
      setConfirmSwitchId(profile.id);
      return;
    }
    setConfirmSwitchId('');
    setSwitchingId(profile.id);
    setFeedback({ tone: 'neutral', text: t('正在切换到 {0} 并等待激活与注册…', profile.label), profileId: profile.id });
    try {
      const res = await apiFetch<SwitchProfileResult>(
        `/api/hosts/${encodeURIComponent(activeHostId)}/profiles/${encodeURIComponent(profile.id)}/switch`,
        {
          method: 'POST',
          body: JSON.stringify({ confirm: true }),
          timeoutMs: 90000,
        }
      );
      setFeedback({ ...formatSwitchResultFeedback(res, profile.label), profileId: profile.id });
    } catch (err) {
      setFeedback({ tone: 'danger', text: err instanceof Error ? err.message : String(err), profileId: profile.id });
    } finally {
      setSwitchingId('');
    }
  };

  const handleUnifiedLogout = async () => {
    await logout();
    if (native.isNative) {
      triggerNativeLogout();
    }
  };

  // --- Full-screen Profile Editor Subpage ---
  if (form) {
    return (
      <div className="subpage">
        <header className="page-header">
          <div className="page-header__left">
            <button type="button" className="icon-btn" aria-label={t('返回设置')} onClick={closeEditor}>
              <ArrowLeft size={20} />
            </button>
            <h1 className="page-header__title">
              {form.editingExisting ? t('编辑绑定 · {0}', form.id) : t('新增号码绑定')}
            </h1>
          </div>
        </header>
        <form className="subpage__body" onSubmit={e => void handleSave(e)}>
          <div className="field">
            <label htmlFor="pf-id">{t('稳定配置 ID')}</label>
            <input
              id="pf-id"
              className="input mono"
              disabled={form.editingExisting}
              placeholder={t('如 voxi / dito1 / ct')}
              value={form.id}
              onChange={e => setForm({ ...form, id: e.target.value })}
            />
          </div>
          <div className="field">
            <label htmlFor="pf-label">{t('展示别名')}</label>
            <input
              id="pf-label"
              className="input"
              placeholder={t('如 VOXI / 中国电信')}
              value={form.label}
              onChange={e => setForm({ ...form, label: e.target.value })}
            />
          </div>
          <div className="field">
            <label htmlFor="pf-number">{t('本机号码')}</label>
            <input
              id="pf-number"
              className="input mono"
              placeholder="0812345678"
              value={form.phoneNumber}
              onChange={e => setForm({ ...form, phoneNumber: e.target.value })}
            />
          </div>
          <div className="field">
            <label htmlFor="pf-iccid">{t('ICCID（18–22位，可选）')}</label>
            <input
              id="pf-iccid"
              className="input mono"
              placeholder="89000000000000000001"
              value={form.iccid}
              onChange={e => setForm({ ...form, iccid: e.target.value })}
            />
          </div>
          <div className="field">
            <label>{t('卡槽提示')}</label>
            <div className="chip-strip">
              {[
                { val: '', label: t('自动') },
                { val: '0', label: t('卡槽 1') },
                { val: '1', label: t('卡槽 2') },
              ].map(opt => (
                <button
                  key={opt.val || 'auto'}
                  type="button"
                  className={`sim-chip ${form.slot === opt.val ? 'sim-chip--selected' : ''}`}
                  onClick={() => setForm({ ...form, slot: opt.val })}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
          <div className="field">
            <label htmlFor="pf-switch">{t('STK 切换菜单名（可选）')}</label>
            <input
              id="pf-switch"
              className="input"
              placeholder={t('如 VOXI / DITO1')}
              value={form.switchTarget}
              onChange={e => setForm({ ...form, switchTarget: e.target.value })}
            />
          </div>
          <button type="submit" className="btn btn--full" disabled={saving}>
            {saving ? t('保存中…') : t('保存绑定')}
          </button>
        </form>
      </div>
    );
  }

  const displayOrigin = native.origin || window.location.origin;
  const displayUser = username || native.username || t('已登录');

  return (
    <>
      <header className="page-header">
        <div className="page-header__left">
          <h1 className="page-header__title">{t('设置')}</h1>
        </div>
        <div className="page-header__actions">
          <span className={`pill ${wsStatus === 'online' ? 'pill--ok' : 'pill--warn'}`}>
            <span className={`dot ${wsStatus === 'online' ? 'dot--ok' : 'dot--warn'}`} />
            {wsStatus === 'online' ? t('已连接') : wsStatus === 'connecting' ? t('连接中') : t('已断开')}
          </span>
        </div>
      </header>

      {/* 1. 应用与通知 */}
      <div className="group-header">
        <span>{t('应用与通知')}</span>
      </div>
      <div className="settings-group">
        {native.isNative && (
          <>
            <div className="settings-row">
              <div className="settings-row__main">
                <span className="settings-row__label">{t('后台保活与系统通知')}</span>
                <span className="settings-row__sub">
                  {native.enabled ? native.statusText || t('后台常驻已开启') : t('已关闭（无常驻通知与推送）')}
                </span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={native.enabled}
                aria-label={t('开关后台保活与通知')}
                className={`switch ${native.enabled ? 'switch--on' : ''}`}
                onClick={() => setNativeKeepAlive(!native.enabled)}
              >
                <span className="switch__thumb" />
              </button>
            </div>
            <div
              className="settings-row settings-row--clickable"
              role="button"
              tabIndex={0}
              onClick={openNativeSettings}
              onKeyDown={e => {
                if (e.key === 'Enter' || e.key === ' ') openNativeSettings();
              }}
            >
              <div className="settings-row__main">
                <span className="settings-row__label">{t('后台保活与锁屏来电引导')}</span>
                <span className="settings-row__sub">{t('按机型适配省电策略、自启动、全屏权限与 5 秒延迟锁屏来电测试')}</span>
              </div>
              <div className="row" style={{ gap: 4, color: 'var(--text-muted)' }}>
                <Shield size={16} />
                <ChevronRight size={16} />
              </div>
            </div>
          </>
        )}

        <div
          className="settings-row settings-row--clickable"
          role="button"
          tabIndex={0}
          onClick={onToggleTheme}
          onKeyDown={e => {
            if (e.key === 'Enter' || e.key === ' ') onToggleTheme();
          }}
        >
          <div className="settings-row__main">
            <span className="settings-row__label">{t('外观主题')}</span>
            <span className="settings-row__sub">{theme === 'dark' ? t('深色模式') : t('浅色模式')}</span>
          </div>
          <span className="pill">
            {theme === 'dark' ? <Moon size={13} /> : <Sun size={13} />}
            {theme === 'dark' ? t('深色') : t('浅色')}
          </span>
        </div>

        <div className="settings-row">
          <div className="settings-row__main">
            <span className="settings-row__label">{t('语言')}</span>
          </div>
          <LanguageChips lang={lang} />
        </div>

        {native.isNative ? (
          <>
            <div
              className="settings-row settings-row--clickable"
              role="button"
              tabIndex={0}
              onClick={() => void handleCheckUpdate()}
              onKeyDown={e => {
                if (e.key === 'Enter' || e.key === ' ') void handleCheckUpdate();
              }}
            >
              <div className="settings-row__main">
                <span className="settings-row__label">{t('检查更新')}</span>
                <span className="settings-row__sub">
                  {checkingUpdate
                    ? t('正在检查新版本…')
                    : updateMessage ||
                      (native.versionName ? t('当前版本 v{0}', native.versionName) : t('点击检查服务端最新版本'))}
                </span>
              </div>
              <div className="row" style={{ gap: 6 }}>
                {hasNewerVersion && <span className="pill pill--ok">{t('新版本 v{0}', apkInfo?.version)}</span>}
                <RefreshCw size={16} className={checkingUpdate ? 'spin' : undefined} style={{ color: 'var(--text-muted)' }} />
              </div>
            </div>
            <div
              className="settings-row settings-row--clickable"
              role="button"
              tabIndex={0}
              onClick={() => window.location.reload()}
              onKeyDown={e => {
                if (e.key === 'Enter' || e.key === ' ') window.location.reload();
              }}
            >
              <div className="settings-row__main">
                <span className="settings-row__label">{t('刷新页面')}</span>
                <span className="settings-row__sub">{t('重新加载最新网页控制台界面')}</span>
              </div>
              <RefreshCw size={16} style={{ color: 'var(--text-muted)' }} />
            </div>
          </>
        ) : (
          apkInfo?.available && (
            <a
              className="settings-row settings-row--clickable"
              href="/api/client/apk"
              download={apkInfo.filename || 'phonelink-client.apk'}
            >
              <div className="settings-row__main">
                <span className="settings-row__label">{t('下载 Android 保活客户端')}</span>
                <span className="settings-row__sub">
                  {apkInfo.version ? `v${apkInfo.version} · ` : ''}
                  {(apkInfo.size / 1024 / 1024).toFixed(2)} MB
                </span>
              </div>
              <Download size={17} style={{ color: 'var(--accent)' }} />
            </a>
          )
        )}
      </div>

      {/* 2. 托管设备 */}
      <div className="group-header">
        <span>{t('托管设备')}</span>
      </div>
      <div className="settings-group">
        {hosts.length === 0 ? (
          <div className="settings-row">
            <span className="muted">{t('尚无已配置的托管线路')}</span>
          </div>
        ) : (
          hosts.map(host => (
            <div
              key={host.id}
              className={`settings-row ${hosts.length > 1 ? 'settings-row--clickable' : ''}`}
              onClick={() => {
                if (hosts.length > 1) setActiveHostId(host.id);
              }}
            >
              <div className="settings-row__main">
                <div className="row" style={{ gap: 6 }}>
                  <span className="settings-row__label">{host.name}</span>
                  <span className="muted mono" style={{ fontSize: 12 }}>
                    {host.id}
                  </span>
                </div>
                <span className="settings-row__sub">
                  {t(
                    '信令{0} · WebRTC {1} · {2}',
                    host.call.precise ? t('就绪') : t('等待'),
                    host.webrtc?.phase ?? 'disconnected',
                    !host.switchCapability
                      ? t('切卡未知')
                      : host.switchCapability.available
                        ? t('切卡就绪')
                        : host.switchCapability.locked
                          ? t('已锁屏')
                          : t('切卡不可用')
                  )}
                </span>
              </div>
              <div className="row" style={{ gap: 6 }}>
                {host.connected && host.battery && typeof host.battery.level === 'number' && (
                  <span
                    className={`pill ${
                      host.battery.level <= 20 && !host.battery.charging
                        ? 'pill--danger'
                        : host.battery.charging || host.battery.full
                          ? 'pill--ok'
                          : ''
                    }`}
                    title={
                      host.battery.temperatureC != null ? t('电池温度 {0}°C', host.battery.temperatureC.toFixed(1)) : undefined
                    }
                  >
                    {host.battery.charging || host.battery.plugged ? <BatteryCharging size={13} /> : <Battery size={13} />}
                    {host.battery.level}%
                    {host.battery.full ? t(' 已充满') : host.battery.charging ? t(' 充电中') : ''}
                  </span>
                )}
                <span className={`pill ${host.connected ? 'pill--ok' : 'pill--danger'}`}>
                  <span className={`dot ${host.connected ? 'dot--ok' : 'dot--danger'}`} />
                  {host.connected ? t('在线') : t('离线')}
                </span>
              </div>
            </div>
          ))
        )}
      </div>

      {/* 3. SIM 与本机号码 */}
      {activeHost && (
        <>
          <div className="group-header">
            <span>{t('SIM 与本机号码 · {0}', activeHost.name)}</span>
            <button type="button" className="btn btn--ghost btn--sm" onClick={openNew}>
              <Plus size={13} /> {t('新增')}
            </button>
          </div>

          {activeHost.switchCapability && !activeHost.switchCapability.available && (
            <p className="muted" style={{ padding: '4px 16px 8px', color: 'var(--warn)', fontSize: 12.5 }}>
              {t('远程切卡受限：{0}', activeHost.switchCapability.reason)}
            </p>
          )}

          {feedback && !feedback.profileId && !switchingId && (
            <p
              className="muted"
              role="status"
              style={{
                padding: '6px 16px',
                color:
                  feedback.tone === 'danger'
                    ? 'var(--danger)'
                    : feedback.tone === 'warn'
                      ? 'var(--warn)'
                      : feedback.tone === 'ok'
                        ? 'var(--ok)'
                        : 'var(--accent)',
              }}
            >
              {feedback.text}
            </p>
          )}

          <div className="settings-group">
            {profiles.length === 0 ? (
              <div className="settings-row">
                <span className="muted">{t('暂无号码配置')}</span>
              </div>
            ) : (
              profiles.map(p => (
                <div key={p.id} className="feed-row" style={{ background: 'transparent' }}>
                  <div className="feed-row__top">
                    <div className="row" style={{ gap: 6, minWidth: 0, flex: 1 }}>
                      <strong style={{ fontSize: 15, whiteSpace: 'nowrap', flexShrink: 0 }}>{p.label}</strong>
                      <span
                        className="mono muted"
                        style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', minWidth: 0 }}
                      >
                        {canonicalNumber(p.phoneNumber) || t('号码未知')}
                      </span>
                    </div>
                    <div className="row" style={{ gap: 4, flexShrink: 0 }}>
                      {!p.active && p.iccid && (
                        <button
                          type="button"
                          className={`btn btn--sm ${confirmSwitchId === p.id ? 'btn--pending' : 'btn--ghost'}`}
                          style={{ whiteSpace: 'nowrap', flexShrink: 0 }}
                          disabled={!activeHost.connected || Boolean(switchingId) || activeHost.switchCapability?.available === false}
                          onClick={() => void handleSwitch(p)}
                        >
                          <RefreshCw size={12} className={switchingId === p.id ? 'spin' : undefined} />
                          {switchingId === p.id ? t('切换中…') : confirmSwitchId === p.id ? t('确认切换') : t('切换')}
                        </button>
                      )}
                      <button type="button" className="icon-btn icon-btn--sm" title={t('编辑')} onClick={() => openEdit(p)}>
                        <Edit2 size={15} />
                      </button>
                      {p.source === 'manual' && (
                        <button type="button" className="icon-btn icon-btn--sm" title={t('删除')} onClick={() => void handleDelete(p.id)}>
                          <Trash2 size={15} />
                        </button>
                      )}
                    </div>
                  </div>
                  <ProfileStatusBadges profile={p} />
                  <div className="muted mono" style={{ fontSize: 11.5 }}>
                    ICCID {p.iccid || t('未知')}
                    {p.subscriptionId != null ? ` · subId=${p.subscriptionId}` : ''}
                  </div>
                  {switchingId === p.id && <SwitchProgress />}
                  {feedback && feedback.profileId === p.id && !switchingId && (
                    <p
                      className="muted"
                      role="status"
                      style={{
                        margin: 0,
                        fontSize: 12.5,
                        color:
                          feedback.tone === 'danger'
                            ? 'var(--danger)'
                            : feedback.tone === 'warn'
                              ? 'var(--warn)'
                              : feedback.tone === 'ok'
                                ? 'var(--ok)'
                                : 'var(--accent)',
                      }}
                    >
                      {feedback.text}
                    </p>
                  )}
                </div>
              ))
            )}
          </div>
        </>
      )}

      {/* 4. 音频诊断（从拨号页移入此处，不打扰日常拨号） */}
      {(activeMedia.active || activeMedia.diagnostics) && (
        <>
          <div className="group-header">
            <span>{t('通话音频诊断')}</span>
          </div>
          <div className="settings-group">
            <details className="diagnostics-panel" style={{ borderTop: 'none' }}>
              <summary>{activeMedia.active ? t('实时音频链路诊断（展开查看）') : t('上次通话音频诊断（展开查看）')}</summary>
              {activeMedia.diagnostics && (
                <div className="diagnostics-box">
                  <div>
                    {t(
                      '服务端收包：{0} 包 · 解码 {1} dBFS',
                      activeMedia.diagnostics.rtp.packets,
                      activeMedia.diagnostics.decoded.dbfs.toFixed(0)
                    )}
                    <meter min={-120} max={0} value={activeMedia.diagnostics.decoded.dbfs} />
                  </div>
                  <div>
                    {t(
                      '上行门控：{0} · 转发 {1} 帧',
                      activeMedia.diagnostics.gateOpen ? t('已放行') : t('等待 {0}', activeMedia.diagnostics.foreground),
                      activeMedia.diagnostics.forwarded.frames
                    )}
                  </div>
                  {activeMedia.diagnostics.device && (
                    <div>
                      {t(
                        '手机注入：收到 {0} · 写入 {1} · {2}',
                        activeMedia.diagnostics.device.receivedFrames,
                        activeMedia.diagnostics.device.writtenFrames,
                        activeMedia.diagnostics.device.gate
                      )}
                    </div>
                  )}
                  {capture && (
                    <div className="mono">
                      Mic: {capture.trackState} enabled={String(capture.trackEnabled)} sent={capture.packets}pkts
                    </div>
                  )}
                </div>
              )}
            </details>
          </div>
        </>
      )}

      {/* 5. 账号（唯一登出入口，展示当前域名与账号） */}
      <div className="group-header">
        <span>{t('当前账号')}</span>
      </div>
      <div className="settings-group" style={{ marginBottom: 20 }}>
        <div className="settings-row">
          <div className="settings-row__main">
            <span className="settings-row__label">{displayUser}</span>
            <span className="settings-row__sub mono">{displayOrigin}</span>
          </div>
        </div>
        <div
          className="settings-row settings-row--clickable"
          role="button"
          tabIndex={0}
          onClick={() => void handleUnifiedLogout()}
          onKeyDown={e => {
            if (e.key === 'Enter' || e.key === ' ') void handleUnifiedLogout();
          }}
        >
          <span className="settings-row__label" style={{ color: 'var(--danger)' }}>
            {t('退出登录')}
          </span>
          <LogOut size={17} style={{ color: 'var(--danger)' }} />
        </div>
      </div>

      {pendingUpdate && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={t('发现新版本')}
          onClick={() => setPendingUpdate(null)}
        >
          <div className="modal-sheet" style={{ maxWidth: 420 }} onClick={e => e.stopPropagation()}>
            <div className="modal-sheet__head">
              <strong style={{ fontSize: 16 }}>{t('发现新版本 v{0}', pendingUpdate.version)}</strong>
            </div>
            <div className="modal-sheet__body">
              <p className="muted">
                {t('当前版本：{0} → 最新版本：v{1}', native.versionName ? `v${native.versionName}` : t('未知'), pendingUpdate.version)}
                <br />
                {t('安装包：{0}（{1} MB）', pendingUpdate.filename, (pendingUpdate.size / 1024 / 1024).toFixed(2))}
              </p>
              <div className="row" style={{ justifyContent: 'flex-end', marginTop: 4 }}>
                <button type="button" className="btn btn--ghost btn--sm" onClick={() => setPendingUpdate(null)}>
                  {t('暂不更新')}
                </button>
                <button
                  type="button"
                  className="btn btn--sm"
                  onClick={() => {
                    const target = pendingUpdate.filename;
                    setPendingUpdate(null);
                    triggerApkDownload(target);
                  }}
                >
                  <Download size={14} /> {t('确认下载')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
