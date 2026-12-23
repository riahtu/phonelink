public class I18nTest {
    public static void main(String[] args) {
        app.phonelink.client.I18n.setLanguage("th");
        eq("รับสาย", app.phonelink.client.I18n.t("接听"));
        eq("สายเข้า · 0812345678", app.phonelink.client.I18n.t("PhoneLink 来电 · 0812345678"));
        eq("การเชื่อมต่อขาดหาย: timeout จะเชื่อมต่อใหม่ใน 3 วินาที", app.phonelink.client.I18n.t("连接中断：timeout，3 秒后重连"));
        eq("สาย: เครื่องที่ 1", app.phonelink.client.I18n.t("线路：เครื่องที่ 1"));
        eq("ข้อความอื่น", app.phonelink.client.I18n.t("ข้อความอื่น"));
        eq(null, app.phonelink.client.I18n.t(null));
        app.phonelink.client.I18n.setLanguage("zh");
        eq("接听", app.phonelink.client.I18n.t("接听"));
        app.phonelink.host.I18n.setLanguage("en");
        eq("Connection lost: reset (reconnecting in 5s)", app.phonelink.host.I18n.t("连接中断：reset（5s 后重连）"));
        eq("Connected (line-1)", app.phonelink.host.I18n.t("已连接 (line-1)"));
        System.out.println("I18nTest PASSED");
    }

    private static void eq(String expected, String actual) {
        if (expected == null ? actual != null : !expected.equals(actual)) {
            throw new AssertionError("expected <" + expected + "> but got <" + actual + ">");
        }
    }
}
