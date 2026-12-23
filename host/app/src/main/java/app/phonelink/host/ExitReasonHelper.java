package app.phonelink.host;

import android.app.ActivityManager;
import android.app.ApplicationExitInfo;
import android.content.Context;
import android.os.Build;

import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.List;
import java.util.Locale;

final class ExitReasonHelper {
    private ExitReasonHelper() {
    }

    static String formatRecentExits(Context ctx, int maxCount, boolean multiline) {
        if (ctx == null || Build.VERSION.SDK_INT < Build.VERSION_CODES.R) {
            return I18n.t("无记录");
        }
        try {
            ActivityManager am = ctx.getSystemService(ActivityManager.class);
            if (am == null) return I18n.t("无记录");
            List<ApplicationExitInfo> infos = am.getHistoricalProcessExitReasons(ctx.getPackageName(), 0, maxCount);
            if (infos == null || infos.isEmpty()) return I18n.t("无记录");
            SimpleDateFormat fmt = new SimpleDateFormat("MM-dd HH:mm", Locale.US);
            StringBuilder sb = new StringBuilder();
            int count = 0;
            for (ApplicationExitInfo info : infos) {
                if (count >= maxCount) break;
                if (count > 0) sb.append(multiline ? "\n" : "; ");
                if (multiline) sb.append("• ");
                sb.append(fmt.format(new Date(info.getTimestamp())))
                    .append(' ')
                    .append(reasonLabel(info.getReason()));
                String proc = info.getProcessName();
                if (proc != null && proc.contains(":")) {
                    sb.append('[').append(proc.substring(proc.indexOf(':'))).append(']');
                }
                String desc = info.getDescription();
                if (desc != null && !desc.trim().isEmpty()) {
                    String trimmed = desc.trim();
                    if (trimmed.length() > 50) trimmed = trimmed.substring(0, 50) + "…";
                    sb.append(" (").append(trimmed).append(')');
                }
                count++;
            }
            return sb.length() == 0 ? I18n.t("无记录") : sb.toString();
        } catch (Exception e) {
            return I18n.t("读取失败：" + e.getClass().getSimpleName());
        }
    }

    private static String reasonLabel(int reason) {
        switch (reason) {
            case ApplicationExitInfo.REASON_EXIT_SELF:
                return I18n.t("主动退出");
            case ApplicationExitInfo.REASON_SIGNALED:
                return I18n.t("信号终止");
            case ApplicationExitInfo.REASON_LOW_MEMORY:
                return I18n.t("内存不足(LMK)");
            case ApplicationExitInfo.REASON_CRASH:
                return I18n.t("Java 崩溃");
            case ApplicationExitInfo.REASON_CRASH_NATIVE:
                return I18n.t("Native 崩溃");
            case ApplicationExitInfo.REASON_ANR:
                return I18n.t("无响应(ANR)");
            case ApplicationExitInfo.REASON_INITIALIZATION_FAILURE:
                return I18n.t("初始化失败");
            case ApplicationExitInfo.REASON_PERMISSION_CHANGE:
                return I18n.t("权限变更");
            case ApplicationExitInfo.REASON_EXCESSIVE_RESOURCE_USAGE:
                return I18n.t("资源占用过高");
            case ApplicationExitInfo.REASON_USER_REQUESTED:
                return I18n.t("用户清理/划卡");
            case ApplicationExitInfo.REASON_USER_STOPPED:
                return I18n.t("用户停止");
            case ApplicationExitInfo.REASON_DEPENDENCY_DIED:
                return I18n.t("依赖进程退出");
            case ApplicationExitInfo.REASON_OTHER:
                return I18n.t("系统终止(OTHER)");
            case 14: // ApplicationExitInfo.REASON_FREEZER (API 33+)
                return I18n.t("系统冻结(FREEZER)");
            case 15: // ApplicationExitInfo.REASON_PACKAGE_STATE_CHANGE (API 34+)
                return I18n.t("包状态变更");
            case 16: // ApplicationExitInfo.REASON_PACKAGE_UPDATED (API 34+)
                return I18n.t("应用更新");
            default:
                return I18n.t("未知(" + reason + ")");
        }
    }
}
