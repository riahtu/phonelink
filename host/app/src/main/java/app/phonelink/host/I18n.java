package app.phonelink.host;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Source text (Chinese) to Thai / English. Pure Java, so CI can test it without Android.
 * Status strings are kept in the source language internally and translated only when shown.
 */
public final class I18n {
    /** {source, Thai, English}; {0} marks a runtime value. */
    static final String[][] MESSAGES = {
        {"PhoneLink 托管", "PhoneLink โฮสต์", "PhoneLink Host"},
        {"特权进程：", "สิทธิ์พิเศษ: ", "Privileged process: "},
        {"服务端：", "เซิร์ฟเวอร์: ", "Server: "},
        {"媒体：", "เสียง: ", "Audio: "},
        {"最近退出原因：", "สาเหตุที่แอปปิดล่าสุด:", "Recent exit reasons:"},
        {"服务地址", "ที่อยู่เซิร์ฟเวอร์", "Server address"},
        {"HTTPS 服务地址", "เช่น https://phone.example.com", "HTTPS server address"},
        {"线路标识 (hostId)", "รหัสสาย (hostId)", "Line ID (hostId)"},
        {"如 line-1", "เช่น line-1", "e.g. line-1"},
        {"托管令牌", "โทเคนของเครื่องโฮสต์", "Host token"},
        {"64 位托管令牌", "โทเคน 64 ตัวอักษร", "64-character host token"},
        {"保存并启动托管", "บันทึกและเริ่มทำงาน", "Save and start"},
        {"停止托管", "หยุดทำงาน", "Stop"},
        {"请填写有效 HTTPS 地址、小写 hostId 及 64 位十六进制令牌", "กรุณากรอกที่อยู่ HTTPS, hostId ตัวพิมพ์เล็ก และโทเคน 64 ตัวให้ถูกต้อง", "Enter a valid HTTPS address, a lowercase hostId and the 64-character hex token"},
        {"未激活时：插 USB，在电脑执行", "ถ้ายังไม่เปิดสิทธิ์: เสียบ USB แล้วรันคำสั่งนี้บนคอมพิวเตอร์", "If not activated, connect USB and run this on a computer:"},
        {"重启手机后：插 USB，在装有 adb 的电脑执行激活命令。已有配置会保留，托管自动连接，无需打开应用。激活后可拔线，运行不依赖 USB。", "หลังรีสตาร์ตเครื่องทุกครั้ง ต้องเสียบ USB แล้วรันคำสั่งเปิดสิทธิ์อีกครั้งบนคอมพิวเตอร์ที่มี adb การตั้งค่าเดิมยังอยู่และแอปจะเชื่อมต่อเอง เมื่อเปิดสิทธิ์แล้วถอดสายได้", "After every restart, connect USB and run the activation command again on a computer with adb. Your settings are kept and the app reconnects by itself. You can unplug USB after activation."},
        {"请在系统设置中允许 PhoneLink 托管自启动与无限制后台运行。", "กรุณาอนุญาตให้ PhoneLink โฮสต์เริ่มอัตโนมัติและทำงานเบื้องหลังแบบไม่จำกัดในการตั้งค่าเครื่อง", "Allow PhoneLink Host to auto-start and run in the background without restrictions."},
        {"特权进程未运行（插 USB 执行激活命令）", "ยังไม่เปิดสิทธิ์ (เสียบ USB แล้วรันคำสั่งเปิดสิทธิ์)", "Not running (connect USB and run the activation command)"},
        {"音频 Binder 已断开", "ช่องเสียงภายในเครื่องขาดหาย", "The audio binder disconnected"},
        {"启动中", "กำลังเริ่ม", "Starting"},
        {"特权进程已退出", "โปรเซสสิทธิ์พิเศษปิดตัว", "The privileged process exited"},
        {"运行中（shell 权限）", "ทำงานอยู่ (สิทธิ์ shell)", "Running (shell permission)"},
        {"初始化失败：{0}", "เริ่มทำงานไม่สำเร็จ: {0}", "Failed to initialise: {0}"},
        {"未连接", "ยังไม่เชื่อมต่อ", "Not connected"},
        {"请填写 HTTPS 服务地址、线路 hostId 和 64 位托管令牌", "กรุณากรอกที่อยู่ HTTPS, hostId และโทเคน 64 ตัว", "Enter the HTTPS address, hostId and 64-character token"},
        {"连接中", "กำลังเชื่อมต่อ", "Connecting"},
        {"连接失败：{0}", "เชื่อมต่อไม่สำเร็จ: {0}", "Connection failed: {0}"},
        {"连接中断：{0}", "การเชื่อมต่อขาดหาย: {0}", "Connection lost: {0}"},
        {"{0}（{1}s 后重连）", "{0} (จะเชื่อมต่อใหม่ใน {1} วินาที)", "{0} (reconnecting in {1}s)"},
        {"网络已断开", "อินเทอร์เน็ตหลุด", "Network disconnected"},
        {"PhoneLink 托管未激活", "PhoneLink โฮสต์ยังไม่เปิดสิทธิ์", "PhoneLink Host is not activated"},
        {"PhoneLink 托管在线", "PhoneLink โฮสต์ออนไลน์", "PhoneLink Host is online"},
        {"PhoneLink 托管重连中", "PhoneLink โฮสต์กำลังเชื่อมต่อใหม่", "PhoneLink Host is reconnecting"},
        {"已连接 ({0})", "เชื่อมต่อแล้ว ({0})", "Connected ({0})"},
        {"通话状态同步失败：{0}", "ซิงก์สถานะสายไม่สำเร็จ: {0}", "Could not sync the call state: {0}"},
        {"协议错误：{0}", "โพรโทคอลผิดพลาด: {0}", "Protocol error: {0}"},
        {"已停止", "หยุดแล้ว", "Stopped"},
        {"音频已就绪", "เสียงพร้อม", "Audio ready"},
        {"音频：{0}", "เสียง: {0}", "Audio: {0}"},
        {"音频失败：{0}", "เสียงขัดข้อง: {0}", "Audio failed: {0}"},
        {"无记录", "ไม่มีข้อมูล", "No records"},
        {"读取失败：{0}", "อ่านข้อมูลไม่สำเร็จ: {0}", "Could not read: {0}"},
        {"主动退出", "แอปปิดเอง", "Exited by itself"},
        {"信号终止", "ถูกสัญญาณระบบสั่งปิด", "Killed by a signal"},
        {"内存不足(LMK)", "หน่วยความจำไม่พอ (LMK)", "Low memory (LMK)"},
        {"Java 崩溃", "แอปขัดข้อง (Java)", "Java crash"},
        {"Native 崩溃", "แอปขัดข้อง (Native)", "Native crash"},
        {"无响应(ANR)", "แอปไม่ตอบสนอง (ANR)", "Not responding (ANR)"},
        {"初始化失败", "เริ่มทำงานไม่สำเร็จ", "Failed to initialise"},
        {"权限变更", "มีการเปลี่ยนสิทธิ์", "Permission changed"},
        {"资源占用过高", "ใช้ทรัพยากรมากเกินไป", "Excessive resource use"},
        {"用户清理/划卡", "ผู้ใช้ปัดแอปทิ้ง", "Swiped away by the user"},
        {"用户停止", "ผู้ใช้หยุดแอป", "Stopped by the user"},
        {"依赖进程退出", "โปรเซสที่เกี่ยวข้องปิดตัว", "A dependency exited"},
        {"系统终止(OTHER)", "ระบบสั่งปิด (OTHER)", "Killed by the system (OTHER)"},
        {"系统冻结(FREEZER)", "ระบบแช่แข็งแอป (FREEZER)", "Frozen by the system (FREEZER)"},
        {"包状态变更", "สถานะแพ็กเกจเปลี่ยน", "Package state changed"},
        {"应用更新", "มีการอัปเดตแอป", "App updated"},
        {"未知({0})", "ไม่ทราบ ({0})", "Unknown ({0})"},
    };

    private static final Map<String, String[]> EXACT = new HashMap<>();
    private static final List<Template> TEMPLATES = new ArrayList<>();
    private static volatile String language = "";

    private static final class Template {
        final String[] entry;
        final Pattern pattern;
        final int weight;

        Template(String[] entry) {
            this.entry = entry;
            String[] parts = entry[0].split("\\{\\d+\\}", -1);
            StringBuilder regex = new StringBuilder();
            int length = 0;
            for (int i = 0; i < parts.length; i++) {
                if (i > 0) regex.append("(.*?)");
                regex.append(Pattern.quote(parts[i]));
                length += parts[i].length();
            }
            pattern = Pattern.compile(regex.toString(), Pattern.DOTALL);
            weight = length;
        }
    }

    static {
        for (String[] entry : MESSAGES) {
            if (entry[0].contains("{0}")) TEMPLATES.add(new Template(entry));
            else EXACT.put(entry[0], entry);
        }
        TEMPLATES.sort((a, b) -> b.weight - a.weight);
    }

    private I18n() {}

    /** "th", "en" or "zh"; anything else follows the phone language. */
    public static void setLanguage(String value) {
        language = value == null ? "" : value;
    }

    public static String language() {
        String lang = language;
        if (lang.equals("th") || lang.equals("en") || lang.equals("zh")) return lang;
        lang = Locale.getDefault().getLanguage();
        return lang.equals("zh") || lang.equals("en") ? lang : "th";
    }

    public static String t(String text) {
        String lang = language();
        if (text == null || lang.equals("zh")) return text;
        int column = lang.equals("th") ? 1 : 2;
        String[] hit = EXACT.get(text);
        if (hit != null) return hit[column];
        for (Template template : TEMPLATES) {
            Matcher m = template.pattern.matcher(text);
            if (!m.matches()) continue;
            String result = template.entry[column];
            StringBuilder out = new StringBuilder();
            int from = 0;
            for (int open = result.indexOf('{'); open >= 0; open = result.indexOf('{', from)) {
                out.append(result, from, open);
                String value = m.group(result.charAt(open + 1) - '0' + 1);
                // A value such as a host name must not be re-matched by the same broad template.
                out.append(value.equals(text) ? value : t(value));
                from = open + 3;
            }
            return out.append(result.substring(from)).toString();
        }
        return text;
    }
}
