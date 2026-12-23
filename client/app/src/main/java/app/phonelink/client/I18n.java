package app.phonelink.client;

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
        {"未启动", "ยังไม่เริ่มทำงาน", "Not started"},
        {"PhoneLink 保活中", "PhoneLink กำลังทำงานเบื้องหลัง", "PhoneLink is running"},
        {"正在初始化连接…", "กำลังเริ่มการเชื่อมต่อ…", "Starting the connection…"},
        {"通知与保活已关闭", "ปิดการทำงานเบื้องหลังและการแจ้งเตือนอยู่", "Background connection and notifications are off"},
        {"保活服务已停止", "หยุดทำงานเบื้องหลังแล้ว", "The background service has stopped"},
        {"模拟测试线路", "สายทดสอบ", "Test line"},
        {"锁屏全屏来电测试", "ทดสอบสายเข้าบนหน้าจอล็อก", "Lock-screen call test"},
        {"未登录，请在设置中输入账号密码", "ยังไม่ได้เข้าสู่ระบบ กรุณากรอกบัญชีในหน้าตั้งค่า", "Not signed in. Enter your account in Settings"},
        {"网络已断开", "อินเทอร์เน็ตหลุด", "Network disconnected"},
        {"请在设置中登录服务端账号", "กรุณาเข้าสู่ระบบในหน้าตั้งค่า", "Sign in to the server in Settings"},
        {"正在连接 {0} …", "กำลังเชื่อมต่อ {0} …", "Connecting to {0} …"},
        {"地址格式无效：{0}", "ที่อยู่เซิร์ฟเวอร์ไม่ถูกต้อง: {0}", "Invalid address: {0}"},
        {"登录会话已失效，请在设置中重新登录", "เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่ในหน้าตั้งค่า", "Your session has expired. Sign in again in Settings"},
        {"连接已断开 ({0})", "หลุดการเชื่อมต่อ ({0})", "Disconnected ({0})"},
        {"连接中断：{0}", "การเชื่อมต่อขาดหาย: {0}", "Connection lost: {0}"},
        {"{0}，{1} 秒后重连", "{0} จะเชื่อมต่อใหม่ใน {1} วินาที", "{0}. Reconnecting in {1} seconds"},
        {"鉴权失败：{0}", "ยืนยันตัวตนไม่สำเร็จ: {0}", "Authentication failed: {0}"},
        {"API Token 无效", "API Token ไม่ถูกต้อง", "Invalid API token"},
        {"正在振铃", "มีสายเข้า", "Ringing"},
        {"来电振铃", "มีสายเข้า", "Incoming call"},
        {"PhoneLink 提醒", "การแจ้งเตือน PhoneLink", "PhoneLink alert"},
        {"已连接 · 在线线路 {0}/{1}", "เชื่อมต่อแล้ว · ออนไลน์ {0}/{1} เครื่อง", "Connected · {0}/{1} lines online"},
        {"PhoneLink 在线保活", "PhoneLink ออนไลน์", "PhoneLink is online"},
        {"PhoneLink 保活重连中", "PhoneLink กำลังเชื่อมต่อใหม่", "PhoneLink is reconnecting"},
        {"PHONELINK 远程来电", "สายเข้าผ่าน PHONELINK", "PHONELINK INCOMING CALL"},
        {"未知号码", "ไม่ทราบเบอร์", "Unknown number"},
        {"线路：{0}", "สาย: {0}", "Line: {0}"},
        {"挂断", "วางสาย", "Hang up"},
        {"接听", "รับสาย", "Answer"},
        {"后台保活连接", "การเชื่อมต่อเบื้องหลัง", "Background connection"},
        {"维持与 PhoneLink 服务端的长连接，确保来电与短信及时送达", "รักษาการเชื่อมต่อกับเซิร์ฟเวอร์ เพื่อให้สายเข้าและ SMS มาถึงทันที", "Keeps the server connection open so calls and SMS arrive on time"},
        {"远程来电提醒", "สายเข้า", "Incoming calls"},
        {"来电时全屏亮屏弹出接听界面并响铃", "แสดงหน้ารับสายเต็มจอพร้อมเสียงเรียกเข้า", "Shows a full-screen call with a ringtone"},
        {"短信与线路提醒", "SMS และสถานะเครื่องโฮสต์", "SMS and line alerts"},
        {"新短信与托管线路状态变更通知", "แจ้งเตือน SMS ใหม่และเครื่องโฮสต์ออนไลน์หรือออฟไลน์", "New SMS and host phone status changes"},
        {"PhoneLink 来电 · {0}", "สายเข้า · {0}", "Incoming call · {0}"},
        {"请先在保活设置中登录账号", "กรุณาเข้าสู่ระบบก่อน", "Sign in first"},
        {"系统下载服务不可用", "ใช้ระบบดาวน์โหลดของเครื่องไม่ได้", "The system download service is unavailable"},
        {"正在下载 PhoneLink 更新包", "กำลังดาวน์โหลด PhoneLink รุ่นใหม่", "Downloading the PhoneLink update"},
        {"开始下载 {0}，完成后可在通知栏点击安装", "เริ่มดาวน์โหลด {0} เมื่อเสร็จแล้วกดติดตั้งจากแถบแจ้งเตือน", "Downloading {0}. Tap the notification to install when it finishes"},
        {"启动下载失败：{0}", "เริ่มดาวน์โหลดไม่สำเร็จ: {0}", "Could not start the download: {0}"},
        {"后台保活与锁屏来电引导", "คู่มือตั้งค่าสายเข้าหน้าจอล็อก", "Lock-screen call setup"},
        {"登录 PhoneLink", "เข้าสู่ระบบ PhoneLink", "Sign in to PhoneLink"},
        {"服务端地址（例如 https://phonelink.example.com）", "ที่อยู่เซิร์ฟเวอร์ (เช่น https://phonelink.example.com)", "Server address (e.g. https://phonelink.example.com)"},
        {"管理员用户名", "ชื่อผู้ใช้", "Username"},
        {"请输入用户名", "กรอกชื่อผู้ใช้", "Enter your username"},
        {"管理员密码（仅用于换取长期设备 Token，本地不保存密码）", "รหัสผ่าน (ไม่ถูกบันทึกไว้ในเครื่อง)", "Password (not stored on this phone)"},
        {"请输入密码", "กรอกรหัสผ่าน", "Enter your password"},
        {"登录并进入控制台", "เข้าสู่ระบบ", "Sign in"},
        {"新短信系统通知提醒", "แจ้งเตือนเมื่อมี SMS ใหม่", "Notify me of new SMS"},
        {"托管线路掉线/恢复提醒", "แจ้งเตือนเมื่อเครื่องโฮสต์ออฟไลน์หรือกลับมาออนไลน์", "Notify me when a host phone goes offline or returns"},
        {"未能直达电池设置页，已跳转应用详情", "เปิดหน้าแบตเตอรี่โดยตรงไม่ได้ จึงเปิดหน้าข้อมูลแอปแทน", "Could not open battery settings, so app info was opened"},
        {"未能直达厂商自启动页，已跳转应用详情", "เปิดหน้าเริ่มอัตโนมัติโดยตรงไม่ได้ จึงเปิดหน้าข้อมูลแอปแทน", "Could not open auto-start settings, so app info was opened"},
        {"系统通知与响铃通道设置", "ตั้งค่าการแจ้งเตือนและเสียงเรียกเข้า", "Notification and ringtone settings"},
        {"5 秒后触发锁屏来电测试（点击后请立即锁屏）", "ทดสอบสายเข้าใน 5 วินาที (กดแล้วล็อกหน้าจอทันที)", "Test call in 5 seconds (lock the screen after tapping)"},
        {"已预约：5 秒后将触发全屏来电，请现在按电源键锁屏测试", "สายทดสอบจะเข้าใน 5 วินาที กดปุ่มเปิด/ปิดเพื่อล็อกหน้าจอตอนนี้", "A test call arrives in 5 seconds. Press the power button now"},
        {"请填写服务端地址、用户名和密码", "กรุณากรอกที่อยู่เซิร์ฟเวอร์ ชื่อผู้ใช้ และรหัสผ่าน", "Enter the server address, username and password"},
        {"正在登录…", "กำลังเข้าสู่ระบบ…", "Signing in…"},
        {"登录失败 ({0})", "เข้าสู่ระบบไม่สำเร็จ ({0})", "Sign-in failed ({0})"},
        {"服务端未返回长期 Token，请确认服务端已更新", "เซิร์ฟเวอร์ไม่ได้ส่ง Token กลับมา กรุณาอัปเดตเซิร์ฟเวอร์", "The server returned no token. Update the server"},
        {"登录成功", "เข้าสู่ระบบแล้ว", "Signed in"},
        {"请求失败：{0}", "เชื่อมต่อไม่สำเร็จ: {0}", "Request failed: {0}"},
        {"登录一次即签发 365 天设备 Token，自动打通后台保活与控制台。", "เข้าสู่ระบบครั้งเดียวใช้ได้ 365 วัน", "Sign in once and stay signed in for 365 days."},
        {"适配系统：", "ระบบเครื่อง: ", "System: "},
        {"保活状态：", "สถานะการเชื่อมต่อ: ", "Connection: "},
        {"已开启", "เปิดแล้ว", "on"},
        {"未开启", "ยังไม่เปิด", "off"},
        {"已关闭", "ปิดอยู่", "off"},
        {"已允许", "อนุญาตแล้ว", "allowed"},
        {"未允许", "ยังไม่อนุญาต", "not allowed"},
        {" · 系统通知：", " · การแจ้งเตือน: ", " · Notifications: "},
        {" · 全屏来电：", " · สายเข้าเต็มจอ: ", " · Full-screen calls: "},
        {"警告：系统已将本应用设为「受限后台」，请在电池设置中改为无限制", "คำเตือน: ระบบจำกัดการทำงานเบื้องหลังของแอปนี้ กรุณาเปลี่ยนเป็น “ไม่จำกัด” ในหน้าตั้งค่าแบตเตอรี่", "Warning: the system restricts this app in the background. Change it to Unrestricted in battery settings"},
        {"最近退出原因：", "สาเหตุที่แอปปิดล่าสุด:", "Recent exit reasons:"},
        {"系统低于 Android 11，无历史退出记录", "ต้องใช้ Android 11 ขึ้นไปจึงจะดูประวัติได้", "Exit history requires Android 11 or later"},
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
        {"小米 HyperOS / MIUI", "Xiaomi HyperOS / MIUI", "Xiaomi HyperOS / MIUI"},
        {"小米 HyperOS / MIUI 必做 4 项", "Xiaomi HyperOS / MIUI: ต้องตั้งค่า 4 ข้อ", "Xiaomi HyperOS / MIUI: 4 required settings"},
        {"完成以下设置并在最近任务中锁定 PhoneLink，即可后台常驻并支持锁屏全屏来电：", "ตั้งค่าให้ครบทุกข้อ แล้วล็อกแอป PhoneLink ไว้ในหน้าแอปล่าสุด เพื่อให้ทำงานเบื้องหลังและแสดงสายเข้าบนหน้าจอล็อกได้:", "Complete every step and lock PhoneLink in recent apps so it keeps running and can show calls on the lock screen:"},
        {"小米省电无限制：", "แบตเตอรี่ไม่จำกัด: ", "Unrestricted battery: "},
        {"1. 省电策略设为「无限制」", "1. ตั้งการประหยัดแบตเตอรี่เป็น “ไม่จำกัด”", "1. Set battery saver to No restrictions"},
        {"2. 开启「自启动」", "2. เปิด “เริ่มอัตโนมัติ”", "2. Turn on Autostart"},
        {"3. 开启「锁屏显示」与「后台弹出界面」", "3. เปิด “แสดงบนหน้าจอล็อก” และ “เปิดหน้าต่างใหม่ขณะทำงานเบื้องหลัง”", "3. Allow Show on Lock screen and Open new windows while running in the background"},
        {"4. 确认「全屏来电通知」权限", "4. อนุญาต “การแจ้งเตือนแบบเต็มหน้าจอ”", "4. Allow full-screen notifications"},
        {"提示：在最近任务界面长按或下拉锁定 PhoneLink，避免一键清理关闭后台。", "เคล็ดลับ: ในหน้าแอปล่าสุด กดค้างที่ PhoneLink แล้วแตะรูปแม่กุญแจ เพื่อไม่ให้ถูกล้างทิ้ง", "Tip: long-press PhoneLink in recent apps and tap the lock so it is not cleared."},
        {"华为 HarmonyOS / EMUI", "Huawei HarmonyOS / EMUI", "Huawei HarmonyOS / EMUI"},
        {"华为 HarmonyOS / EMUI 必做 4 项", "Huawei HarmonyOS / EMUI: ต้องตั้งค่า 4 ข้อ", "Huawei HarmonyOS / EMUI: 4 required settings"},
        {"完成以下设置并在最近任务下拉锁定 PhoneLink，即可后台常驻并支持锁屏全屏来电：", "ตั้งค่าให้ครบทุกข้อ แล้วล็อกแอป PhoneLink ไว้ในหน้าแอปล่าสุด เพื่อให้ทำงานเบื้องหลังและแสดงสายเข้าบนหน้าจอล็อกได้:", "Complete every step and lock PhoneLink in recent apps so it keeps running and can show calls on the lock screen:"},
        {"电池优化豁免：", "ยกเว้นการเพิ่มประสิทธิภาพแบตเตอรี่: ", "Battery optimisation exemption: "},
        {"1. 电池优化设为「不允许 / 无限制」", "1. ปิดการเพิ่มประสิทธิภาพแบตเตอรี่ (ไม่อนุญาต / ไม่จำกัด)", "1. Set battery optimisation to Don’t allow / Unrestricted"},
        {"2. 应用启动管理改为「手动管理」并全开", "2. การเปิดใช้แอป: เลือก “จัดการด้วยตนเอง” และเปิดทุกตัวเลือก", "2. App launch: choose Manage manually and turn everything on"},
        {"3. 开启「悬浮窗 / 锁屏显示」权限", "3. อนุญาต “แสดงทับแอปอื่น / แสดงบนหน้าจอล็อก”", "3. Allow display over other apps / on the lock screen"},
        {"提示：在应用启动管理中关闭「自动管理」，打开允许自启动、关联启动与后台活动；最近任务下拉锁定。", "เคล็ดลับ: ปิด “จัดการอัตโนมัติ” แล้วเปิดการเริ่มอัตโนมัติ การเริ่มแบบรอง และการทำงานเบื้องหลัง จากนั้นปัดลงที่แอปในหน้าแอปล่าสุดเพื่อล็อก", "Tip: turn off automatic management, allow auto-launch, secondary launch and background activity, then pull PhoneLink down in recent apps to lock it."},
        {"荣耀 MagicOS", "HONOR MagicOS", "HONOR MagicOS"},
        {"荣耀 MagicOS 必做 4 项", "HONOR MagicOS: ต้องตั้งค่า 4 ข้อ", "HONOR MagicOS: 4 required settings"},
        {"OPPO / 一加 / realme (ColorOS)", "OPPO / OnePlus / realme (ColorOS)", "OPPO / OnePlus / realme (ColorOS)"},
        {"ColorOS / OxygenOS 必做 4 项", "ColorOS / OxygenOS: ต้องตั้งค่า 4 ข้อ", "ColorOS / OxygenOS: 4 required settings"},
        {"完成以下设置并在最近任务锁定 PhoneLink，即可后台常驻并支持锁屏全屏来电：", "ตั้งค่าให้ครบทุกข้อ แล้วล็อกแอป PhoneLink ไว้ในหน้าแอปล่าสุด เพื่อให้ทำงานเบื้องหลังและแสดงสายเข้าบนหน้าจอล็อกได้:", "Complete every step and lock PhoneLink in recent apps so it keeps running and can show calls on the lock screen:"},
        {"1. 耗电管理设为「允许完全后台行为」", "1. การใช้แบตเตอรี่: เปิด “อนุญาตกิจกรรมเบื้องหลังทั้งหมด”", "1. Battery usage: allow full background activity"},
        {"2. 开启「允许自启动」与后台运行", "2. เปิด “อนุญาตให้เริ่มอัตโนมัติ” และการทำงานเบื้องหลัง", "2. Allow auto-launch and background running"},
        {"3. 开启「悬浮窗 / 后台弹出」权限", "3. อนุญาต “หน้าต่างลอย / แสดงหน้าจอขณะอยู่เบื้องหลัง”", "3. Allow floating windows / background pop-ups"},
        {"提示：在最近任务点击应用右上角菜单选择「锁定」，并在电池设置中关闭智能耗电保护。", "เคล็ดลับ: ในหน้าแอปล่าสุด แตะเมนูมุมขวาบนของแอปแล้วเลือก “ล็อก” และปิดการประหยัดแบตเตอรี่อัจฉริยะ", "Tip: in recent apps open the app’s menu and choose Lock, then turn off smart battery protection."},
        {"OriginOS / Funtouch OS 必做 4 项", "OriginOS / Funtouch OS: ต้องตั้งค่า 4 ข้อ", "OriginOS / Funtouch OS: 4 required settings"},
        {"1. 耗电管理设为「允许后台高耗电」", "1. การใช้แบตเตอรี่: อนุญาต “ใช้พลังงานสูงเบื้องหลัง”", "1. Battery: allow high background power use"},
        {"2. 开启「自启动」权限", "2. เปิดสิทธิ์ “เริ่มอัตโนมัติ”", "2. Allow Autostart"},
        {"3. 开启「后台弹出界面」与「锁屏显示」", "3. เปิด “แสดงหน้าต่างขณะอยู่เบื้องหลัง” และ “แสดงบนหน้าจอล็อก”", "3. Allow background pop-ups and lock-screen display"},
        {"提示：在最近任务界面下拉锁定 PhoneLink，防止系统一键加速清理后台。", "เคล็ดลับ: ในหน้าแอปล่าสุด ปัดลงที่ PhoneLink เพื่อล็อก ไม่ให้ถูกล้างเมื่อเร่งความเร็วเครื่อง", "Tip: pull PhoneLink down in recent apps to lock it against one-tap cleaning."},
        {"三星 One UI", "Samsung One UI", "Samsung One UI"},
        {"三星 One UI 必做 4 项", "Samsung One UI: ต้องตั้งค่า 4 ข้อ", "Samsung One UI: 4 required settings"},
        {"完成以下设置以防止 One UI 自动休眠后台连接并确保锁屏全屏来电：", "ตั้งค่าให้ครบเพื่อไม่ให้ One UI พักการเชื่อมต่อเบื้องหลัง และแสดงสายเข้าบนหน้าจอล็อกได้:", "Complete these settings so One UI does not put the connection to sleep and calls show on the lock screen:"},
        {"电池不受限制：", "แบตเตอรี่ไม่จำกัด: ", "Unrestricted battery: "},
        {"1. 电池用量设为「不受限制」", "1. ตั้งการใช้แบตเตอรี่เป็น “ไม่จำกัด”", "1. Set battery usage to Unrestricted"},
        {"2. 加入「从不自动休眠的应用」", "2. เพิ่มใน “แอปที่ไม่มีการพัก”", "2. Add to Never auto sleeping apps"},
        {"3. 允许「出现在顶部 / 悬浮窗」（建议）", "3. อนุญาต “ปรากฏด้านบน” (แนะนำ)", "3. Allow Appear on top (recommended)"},
        {"提示：在「设置 → 电池 → 后台使用限制」中将 PhoneLink 加入「从不自动休眠的应用」。", "เคล็ดลับ: ไปที่ การตั้งค่า → แบตเตอรี่ → ขีดจำกัดการใช้งานพื้นหลัง แล้วเพิ่ม PhoneLink ใน “แอปที่ไม่มีการพัก”", "Tip: in Settings → Battery → Background usage limits, add PhoneLink to Never auto sleeping apps."},
        {"魅族 Flyme", "Meizu Flyme", "Meizu Flyme"},
        {"魅族 Flyme 必做 4 项", "Meizu Flyme: ต้องตั้งค่า 4 ข้อ", "Meizu Flyme: 4 required settings"},
        {"1. 忽略电池优化（允许后台运行）", "1. ปิดการเพิ่มประสิทธิภาพแบตเตอรี่ (ให้ทำงานเบื้องหลังได้)", "1. Ignore battery optimisation (allow background running)"},
        {"2. 后台管理设为「允许后台运行 / 自启动」", "2. จัดการเบื้องหลัง: อนุญาตให้ทำงานเบื้องหลังและเริ่มอัตโนมัติ", "2. Background management: allow background running and autostart"},
        {"提示：在手机管家中允许后台运行，并在最近任务界面锁定 PhoneLink。", "เคล็ดลับ: อนุญาตการทำงานเบื้องหลังในแอปจัดการเครื่อง และล็อก PhoneLink ในหน้าแอปล่าสุด", "Tip: allow background running in the phone manager and lock PhoneLink in recent apps."},
        {"Android 通用", "Android ทั่วไป", "Generic Android"},
        {"Android 后台保活与锁屏来电必做 4 项", "Android: ต้องตั้งค่า 4 ข้อ", "Android: 4 required settings"},
        {"完成以下系统设置，即可保持 WSS 后台常驻并支持锁屏全屏来电：", "ตั้งค่าให้ครบเพื่อให้แอปทำงานเบื้องหลังและแสดงสายเข้าบนหน้าจอล็อกได้:", "Complete these settings to keep the connection alive and show calls on the lock screen:"},
        {"电池无限制：", "แบตเตอรี่ไม่จำกัด: ", "Unrestricted battery: "},
        {"1. 电池优化设为「不受限制 / 不优化」", "1. ตั้งแบตเตอรี่เป็น “ไม่จำกัด / ไม่เพิ่มประสิทธิภาพ”", "1. Set battery to Unrestricted / Not optimised"},
        {"2. 检查应用「后台使用与后台流量」", "2. ตรวจสอบการใช้งานและข้อมูลเบื้องหลังของแอป", "2. Check background usage and background data"},
        {"3. 允许「显示在其他应用上层」（建议）", "3. อนุญาต “แสดงทับแอปอื่น” (แนะนำ)", "3. Allow Display over other apps (recommended)"},
        {"提示：若使用厂商定制系统，请在电池或自启动管理中放行 PhoneLink 并在最近任务中锁定。", "เคล็ดลับ: หากเครื่องใช้ระบบเฉพาะยี่ห้อ ให้อนุญาต PhoneLink ในหน้าแบตเตอรี่หรือเริ่มอัตโนมัติ และล็อกในหน้าแอปล่าสุด", "Tip: on a customised system, allow PhoneLink in battery or autostart settings and lock it in recent apps."},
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
