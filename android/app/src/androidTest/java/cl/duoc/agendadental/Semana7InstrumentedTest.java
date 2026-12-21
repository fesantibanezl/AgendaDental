package cl.duoc.agendadental;

import static org.junit.Assert.*;

import android.app.Activity;
import android.app.Instrumentation;
import android.accessibilityservice.AccessibilityServiceInfo;
import android.content.Context;
import android.content.Intent;
import android.database.Cursor;
import android.database.sqlite.SQLiteDatabase;
import android.graphics.Bitmap;
import android.graphics.Rect;
import android.os.Bundle;
import android.os.SystemClock;
import android.view.MotionEvent;
import android.view.KeyEvent;
import android.view.InputDevice;
import android.view.WindowInsets;
import android.view.accessibility.AccessibilityNodeInfo;
import android.webkit.WebView;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import androidx.core.view.WindowCompat;
import org.json.JSONArray;
import org.json.JSONObject;
import org.junit.Test;
import org.junit.runner.RunWith;
import java.io.File;
import java.io.FileOutputStream;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicReference;

/** Pruebas del APK release real. Este código vive solo en el APK de pruebas. */
@RunWith(AndroidJUnit4.class)
public class Semana7InstrumentedTest {
    private Instrumentation inst;
    private WebView web;
    private MainActivity mainActivity;
    private Context context;
    private File output;
    private final JSONObject report = new JSONObject();
    private final JSONArray metrics = new JSONArray();
    private String phase;
    private String password;
    private static final String USER = "s7mqa";

    @Test public void recorridoAndroidRelease() throws Exception {
        inst = InstrumentationRegistry.getInstrumentation();
        AccessibilityServiceInfo accessibility = inst.getUiAutomation().getServiceInfo();
        accessibility.flags |= AccessibilityServiceInfo.FLAG_REPORT_VIEW_IDS;
        inst.getUiAutomation().setServiceInfo(accessibility);
        context = inst.getTargetContext();
        Bundle args = InstrumentationRegistry.getArguments();
        phase = args.getString("fase", "preparar");
        password = args.getString("qaPassword", "");
        assertTrue("El ejecutor debe proporcionar una clave temporal", password.length() >= 8);
        output = new File(context.getExternalFilesDir(null), "pruebas-s7");
        assertTrue(output.isDirectory() || output.mkdirs());
        report.put("fase", phase).put("paquete", context.getPackageName())
            .put("androidApi", android.os.Build.VERSION.SDK_INT)
            .put("modelo", android.os.Build.MODEL)
            .put("depurable", (context.getApplicationInfo().flags & android.content.pm.ApplicationInfo.FLAG_DEBUGGABLE) != 0)
            .put("metodo", "Instrumentation sobre APK release; eventos de interfaz en WebView y cámara nativa; SQLite leído sin sustituir plugins");
        assertFalse("Debe probarse una aplicación sin depuración", report.getBoolean("depurable"));
        long start = SystemClock.elapsedRealtime();
        try {
            Intent intent = context.getPackageManager().getLaunchIntentForPackage(context.getPackageName());
            assertNotNull(intent);
            Activity activity = inst.startActivitySync(intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
            assertTrue(activity instanceof MainActivity);
            mainActivity = (MainActivity) activity;
            inst.runOnMainSync(() -> web = ((MainActivity) activity).getBridge().getWebView());
            waitJs("document.querySelector('app-login:not(.ion-page-hidden), app-home:not(.ion-page-hidden)') !== null", 45000);
            metric("aperturaHastaInterfazMs", start);
            assertEquals("android", js("Capacitor.getPlatform()"));
            if (phase.equals("preparar")) prepare();
            else if (phase.equals("persistencia")) persistence();
            else if (phase.equals("ubicacion")) location();
            else throw new AssertionError("Fase desconocida");
            report.put("aprobado", true);
        } catch (Throwable error) {
            report.put("aprobado", false).put("error", error.toString());
            screenshot("error-" + phase);
            throw new AssertionError(error);
        } finally {
            report.put("metricas", metrics).put("duracionTotalMs", SystemClock.elapsedRealtime() - start);
            write("resultado-" + phase + ".json", report.toString(2));
        }
    }

    private void prepare() throws Exception {
        route("login"); screenshot("01-login-android");
        checkKeyboard();
        button("app-login:not(.ion-page-hidden)", "Crear cuenta"); route("registro");
        for (String[] pair : new String[][]{{"nombre","Paciente"},{"apellido","Movil"},{"rut","12.345.678-5"},
            {"correo","movil.s7@example.com"},{"telefono","912345678"},{"usuario",USER},{"clave",password},{"confirmacion",password}}) {
            input("registro", pair[0], pair[1]);
        }
        click("app-registro:not(.ion-page-hidden) mat-datepicker-toggle button");
        for (int n=0; n<8 && !hasText(".mat-calendar-body-cell-content", "2000"); n++) click(".mat-calendar-previous-button");
        clickText(".mat-calendar-body-cell-content", "2000");
        click("button.mat-calendar-body-cell"); click("button.mat-calendar-body-cell");
        long start = SystemClock.elapsedRealtime();
        button("app-registro:not(.ion-page-hidden)", "Crear cuenta"); route("home"); metric("registroPBKDF2YSQLiteMs", start);
        screenshot("02-inicio-android");
        click("app-home:not(.ion-page-hidden) a[href='/reservar-cita']"); route("reservar-cita");
        select("prestacion", "evaluacion"); select("profesional", "camila");
        click("app-reservar-cita:not(.ion-page-hidden) mat-datepicker-toggle button");
        click(".mat-calendar-next-button");
        js("(()=>{document.querySelectorAll('button.mat-calendar-body-cell')[2].click(); return true;})()");
        waitJs("!document.querySelector('mat-calendar')", 10000);
        select("hora", "09:00"); screenshot("03-reserva-android");
        start = SystemClock.elapsedRealtime();
        button("app-reservar-cita:not(.ion-page-hidden)", "Reservar"); route("mis-citas");
        waitJs("document.querySelector('app-tarjeta-cita')?.innerText.includes('Confirmada')", 15000);
        metric("reservaSQLiteHastaConfirmacionMs", start); screenshot("04-cita-android");
        verifyDatabase();
        // Regresa con navegación de la propia app, no modificando datos internos.
        button("app-mis-citas:not(.ion-page-hidden)", "Inicio");
        route("home");
        click("app-home:not(.ion-page-hidden) a[href='/perfil']"); route("perfil");
        screenshot("05-perfil-android");
        input("perfil", "nombre", "Paciente Movil QA");
        start = SystemClock.elapsedRealtime();
        button("app-perfil:not(.ion-page-hidden) app-mis-datos", "Guardar");
        waitJs("document.querySelector('app-perfil .perfil-estado')?.innerText.includes('Perfil actualizado.')", 30000);
        metric("guardarPerfilHTTPYSQLiteMs",start);
        report.put("perfilGuardadoPorHTTPDesdeAndroid",true);
        start = SystemClock.elapsedRealtime();
        button("app-perfil:not(.ion-page-hidden) app-foto-perfil", "Tomar foto");
        captureNativePhoto();
        waitJs("document.querySelector('app-foto-perfil img')?.getAttribute('src')?.startsWith('data:image/')", 45000);
        metric("capturaNativaHastaMiniaturaMs", start);
        String src = String.valueOf(js("document.querySelector('app-foto-perfil img').getAttribute('src')"));
        report.put("fotoBytesBase64", src.length()).put("fotoCapturadaPorCamaraNativa", true);
        screenshot("06-foto-nativa-android");
        AtomicReference<Boolean> contrast = new AtomicReference<>(false);
        inst.runOnMainSync(() -> contrast.set(WindowCompat.getInsetsController(mainActivity.getWindow(),mainActivity.getWindow().getDecorView()).isAppearanceLightStatusBars()));
        assertTrue("Los iconos del sistema deben contrastar al volver de la cámara",contrast.get());
        report.put("barrasConContrasteTrasCamara",true);
    }

    private void persistence() throws Exception {
        route("home");
        report.put("sesionRecuperadaTrasForceStop", true);
        long start = SystemClock.elapsedRealtime();
        click("app-home:not(.ion-page-hidden) a[href='/mis-citas']"); route("mis-citas");
        waitJs("document.querySelector('app-tarjeta-cita')?.innerText.includes('Confirmada')", 15000);
        metric("abrirCitasPersistidasMs", start); screenshot("07-cita-tras-cierre-android");
        verifyDatabase();
        button("app-mis-citas:not(.ion-page-hidden)", "Inicio"); route("home");
        click("app-home:not(.ion-page-hidden) a[href='/perfil']"); route("perfil");
        waitJs("document.querySelector('app-foto-perfil img')?.getAttribute('src')?.startsWith('data:image/')", 20000);
        waitJs("document.querySelector('app-perfil ion-input[name=nombre]')?.value === 'Paciente Movil QA'",20000);
        report.put("perfilConservadoTrasForceStop",true);
        report.put("fotoConservadaTrasForceStop", true);
        screenshot("08-foto-tras-cierre-android");
        button("app-perfil:not(.ion-page-hidden)", "Inicio"); route("home");
        button("app-home:not(.ion-page-hidden)", "Cerrar sesión"); route("login");
        input("login", "usuario", USER); input("login", "clave", password);
        start = SystemClock.elapsedRealtime(); button("app-login:not(.ion-page-hidden)", "Ingresar"); route("home"); metric("ingresoCuentaRegistradaMs", start);
    }

    private void location() throws Exception {
        route("home");
        long start = SystemClock.elapsedRealtime();
        button("app-home:not(.ion-page-hidden)", "Mi ubicación"); route("mapa");
        for (int n=0; n<20; n++) {
            clickPermission();
            if (Boolean.TRUE.equals(js("document.querySelector('app-mapa')?.innerText.includes('Latitud:')"))) break;
            SystemClock.sleep(1000);
        }
        waitJs("document.querySelector('app-mapa')?.innerText.includes('Latitud:')", 25000);
        metric("geolocalizacionNativaHastaCoordenadasMs", start);
        waitJs("document.querySelector('app-mapa')?.innerText.includes('Ubicación en actualización.')", 20000);
        String text = String.valueOf(js("document.querySelector('app-mapa:not(.ion-page-hidden)').innerText"));
        assertTrue("La ubicación debe proceder del GPS simulado en Android", text.contains("33,437") || text.contains("33.437"));
        report.put("ubicacionAndroid", true).put("coordenadasDePrueba", "-33.4372,-70.6506 (simuladas por el emulador)")
            .put("seguimientoActivo", true);
        SystemClock.sleep(4000);
        report.put("mapaVisible", Boolean.TRUE.equals(js("!!document.querySelector('capacitor-google-map .gm-style') && !document.querySelector('.gm-err-container')")))
            .put("textoPantalla", text);
        screenshot("09-geolocalizacion-android");
        button("app-mapa:not(.ion-page-hidden)", "Inicio"); route("home");
        button("app-home:not(.ion-page-hidden)", "Mi ubicación"); route("mapa");
        waitJs("document.querySelector('app-mapa')?.innerText.includes('Ubicación en actualización.')", 25000);
        report.put("seguimientoReiniciadoAlVolver", true);
        screenshot("10-mapa-reabierto-android");
        button("app-mapa:not(.ion-page-hidden)", "Inicio"); route("home");
    }

    private void verifyDatabase() throws Exception {
        File dbFile = context.getDatabasePath("agendadental.db");
        assertTrue("Debe existir el archivo SQLite nativo", dbFile.isFile());
        try (SQLiteDatabase db = SQLiteDatabase.openDatabase(dbFile.getPath(), null, SQLiteDatabase.OPEN_READONLY)) {
            try (Cursor c = db.rawQuery("PRAGMA integrity_check", null)) { assertTrue(c.moveToFirst()); assertEquals("ok", c.getString(0)); }
            try (Cursor c = db.rawQuery("PRAGMA foreign_key_check", null)) { assertEquals(0, c.getCount()); }
            try (Cursor c = db.rawQuery("SELECT count(*) FROM citas WHERE usuario=? AND estado='Confirmada'", new String[]{USER})) { assertTrue(c.moveToFirst()); assertEquals(1, c.getInt(0)); }
            JSONArray times = new JSONArray();
            for (int i=0;i<20;i++) {
                long t = SystemClock.elapsedRealtimeNanos();
                try (Cursor c = db.rawQuery("SELECT id,fecha,hora,estado FROM citas WHERE usuario=?",new String[]{USER})) { assertEquals(1,c.getCount()); }
                times.put((SystemClock.elapsedRealtimeNanos()-t)/1_000_000.0);
            }
            report.put("sqlite",new JSONObject().put("motor","SQLite Android real").put("archivo","databases/agendadental.db")
                .put("bytes",dbFile.length()).put("integridad","ok").put("citasConfirmadas",1).put("consultasMs",times));
        }
    }

    private void captureNativePhoto() throws Exception {
        boolean shutter = false, confirmed = false;
        for (int n=0;n<75;n++) {
            clickPermission();
            if (Boolean.TRUE.equals(js("!!document.querySelector('app-foto-perfil img')"))) return;
            if (!shutter) shutter = clickNative("shutter", "capture_button", "Take photo", "Tomar foto", "Capture photo");
            else if (!confirmed) confirmed = clickNative("done_button", "confirm_button", "Done", "OK", "Aceptar", "Usar foto");
            SystemClock.sleep(1000);
        }
        throw new AssertionError("La cámara nativa no devolvió una foto confirmada");
    }
    private void clickPermission() { clickNative("permission_allow_foreground_only_button", "permission_allow_one_time_button", "permission_allow_button"); }
    private boolean clickNative(String... labels) {
        AccessibilityNodeInfo root = inst.getUiAutomation().getRootInActiveWindow();
        return findAndClick(root, labels);
    }
    private boolean findAndClick(AccessibilityNodeInfo node, String[] labels) {
        if (node == null) return false;
        String id = String.valueOf(node.getViewIdResourceName());
        String text = String.valueOf(node.getText());
        String desc = String.valueOf(node.getContentDescription());
        for (String label : labels) if ((id.contains(label) || text.equals(label) || desc.equals(label)) && node.isVisibleToUser()) {
            if (node.performAction(AccessibilityNodeInfo.ACTION_CLICK)) return true;
            Rect r = new Rect(); node.getBoundsInScreen(r);
            tapNative(r.centerX(),r.centerY());
            return true;
        }
        for (int i=0;i<node.getChildCount();i++) if (findAndClick(node.getChild(i), labels)) return true;
        return false;
    }
    private Object js(String expression) throws Exception {
        AtomicReference<String> result = new AtomicReference<>(); CountDownLatch done = new CountDownLatch(1);
        inst.runOnMainSync(() -> web.evaluateJavascript("(()=>{" + "return (" + expression + ");})()", value -> {result.set(value);done.countDown();}));
        assertTrue("Sin respuesta de WebView", done.await(15, TimeUnit.SECONDS));
        return new JSONArray("["+result.get()+"]").get(0);
    }
    private void waitJs(String expression, long timeout) throws Exception {
        long end = SystemClock.elapsedRealtime()+timeout;
        while (SystemClock.elapsedRealtime()<end) { if (Boolean.TRUE.equals(js(expression))) return; SystemClock.sleep(150); }
        throw new AssertionError("No se cumplió: "+expression+"; ruta="+js("location.pathname")+"; pantalla="+js("document.body.innerText.slice(0,1400)"));
    }
    private void route(String page) throws Exception { waitJs("location.pathname === "+JSONObject.quote("/"+page)+" && !!document.querySelector("+JSONObject.quote("app-"+page+":not(.ion-page-hidden)")+")",30000); SystemClock.sleep(400); }
    private void click(String selector) throws Exception {
        waitJs("!!document.querySelector("+JSONObject.quote(selector)+")",15000);
        js("(()=>{const e=document.querySelector("+JSONObject.quote(selector)+");e.scrollIntoView({block:'center'});e.click();return true;})()"); SystemClock.sleep(350);
    }
    private boolean hasText(String selector,String text) throws Exception { return Boolean.TRUE.equals(js("[...document.querySelectorAll("+JSONObject.quote(selector)+")].some(e=>e.textContent.trim() === "+JSONObject.quote(text)+")")); }
    private void clickText(String selector,String text) throws Exception {
        waitJs("[...document.querySelectorAll("+JSONObject.quote(selector)+")].some(e=>e.textContent.trim() === "+JSONObject.quote(text)+")",15000);
        js("(()=>{const e=[...document.querySelectorAll("+JSONObject.quote(selector)+")].find(e=>e.textContent.trim() === "+JSONObject.quote(text)+");e.scrollIntoView({block:'center'});e.click();return true;})()"); SystemClock.sleep(350);
    }
    private void button(String scope,String text) throws Exception { clickText(scope+" ion-button",text); }
    private void input(String page,String name,String value) throws Exception {
        String selector = "app-"+page+":not(.ion-page-hidden) ion-input[name='"+name+"']";
        waitJs("!!document.querySelector("+JSONObject.quote(selector)+")",10000);
        js("(()=>{const e=document.querySelector("+JSONObject.quote(selector)+");e.value="+JSONObject.quote(value)+";e.dispatchEvent(new CustomEvent('ionInput',{bubbles:true,composed:true,detail:{value:e.value}}));return true;})()");
    }
    private void select(String name,String value) throws Exception {
        String selector = "app-reservar-cita:not(.ion-page-hidden) ion-select[name='"+name+"']";
        js("(()=>{const e=document.querySelector("+JSONObject.quote(selector)+");e.value="+JSONObject.quote(value)+";e.dispatchEvent(new CustomEvent('ionChange',{bubbles:true,detail:{value:e.value}}));return true;})()");SystemClock.sleep(350);
    }
    private void metric(String name,long start) throws Exception { metrics.put(new JSONObject().put("nombre",name).put("ms",SystemClock.elapsedRealtime()-start)); }
    private void checkKeyboard() throws Exception {
        // Un diálogo del sistema puede quedar encima tras el primer arranque del AVD.
        // Solo se responde a 'Wait'; nunca se ignora un error de la aplicación.
        if (nativeContains(inst.getUiAutomation().getRootInActiveWindow(), "System UI")) {
            report.put("dialogoSistemaDurantePreparacion",true);
            clickNative("android:id/aerr_wait");
            SystemClock.sleep(1000);
        }
        boolean shown=false;
        for(int i=0;i<150;i++) {
            AtomicReference<Boolean> value=new AtomicReference<>(false);
            inst.runOnMainSync(() -> {WindowInsets insets=web.getRootWindowInsets();value.set(insets!=null && insets.isVisible(WindowInsets.Type.ime()));});
            if(value.get()){shown=true;break;}
            // La jerarquía Android entrega coordenadas reales incluso con wm size/density.
            if(i%5==0) focusNativeInput(inst.getUiAutomation().getRootInActiveWindow());
            SystemClock.sleep(200);
        }
        assertTrue("El teclado Android debe abrirse al tocar el usuario",shown);
        screenshot("01b-teclado-android"); report.put("tecladoNativoVerificado",true);
        inst.getUiAutomation().injectInputEvent(new KeyEvent(KeyEvent.ACTION_DOWN,KeyEvent.KEYCODE_BACK),true);
        inst.getUiAutomation().injectInputEvent(new KeyEvent(KeyEvent.ACTION_UP,KeyEvent.KEYCODE_BACK),true);
        SystemClock.sleep(400);
        assertTrue("La interfaz no debe desbordar horizontalmente",Boolean.TRUE.equals(js("document.documentElement.scrollWidth <= innerWidth+1")));
        report.put("sinDesbordeHorizontal",true);
    }
    private void screenshot(String name) throws Exception {
        if(web!=null) {
            try {
                waitJs("!document.getAnimations().some(a=>a.playState==='running' && Number.isFinite(a.effect.getComputedTiming().iterations))",15000);
                waitJs("[...document.querySelectorAll('app-foto-perfil img')].every(i=>i.complete && i.naturalWidth>0)",10000);
                CountDownLatch painted=new CountDownLatch(1);
                inst.runOnMainSync(() -> {web.postVisualStateCallback(0,new WebView.VisualStateCallback(){@Override public void onComplete(long id){painted.countDown();}});web.invalidate();});
                painted.await(5,TimeUnit.SECONDS);
                SystemClock.sleep(700);
            } catch(Exception ignored) { /* En errores se conserva igualmente la pantalla actual. */ }
        }
        Bitmap bitmap=inst.getUiAutomation().takeScreenshot();
        if(bitmap!=null)try(FileOutputStream stream=new FileOutputStream(new File(output,name+".png"))){bitmap.compress(Bitmap.CompressFormat.PNG,100,stream);}
    }
    private boolean nativeContains(AccessibilityNodeInfo node,String text) {
        if(node==null)return false;
        if(String.valueOf(node.getText()).contains(text))return true;
        for(int i=0;i<node.getChildCount();i++)if(nativeContains(node.getChild(i),text))return true;
        return false;
    }
    private boolean focusNativeInput(AccessibilityNodeInfo node) {
        if(node==null)return false;
        if(node.isVisibleToUser() && !node.isPassword() &&
           (node.isEditable() || "android.widget.EditText".contentEquals(String.valueOf(node.getClassName())))) {
            Rect r=new Rect();node.getBoundsInScreen(r);
            node.performAction(AccessibilityNodeInfo.ACTION_FOCUS);
            node.performAction(AccessibilityNodeInfo.ACTION_CLICK);
            tapNative(r.centerX(),r.centerY());
            return true;
        }
        for(int i=0;i<node.getChildCount();i++)if(focusNativeInput(node.getChild(i)))return true;
        return false;
    }
    private void tapNative(float x,float y) {
        long t=SystemClock.uptimeMillis();
        MotionEvent down=MotionEvent.obtain(t,t,MotionEvent.ACTION_DOWN,x,y,0);
        MotionEvent up=MotionEvent.obtain(t,t+80,MotionEvent.ACTION_UP,x,y,0);
        down.setSource(InputDevice.SOURCE_TOUCHSCREEN);up.setSource(InputDevice.SOURCE_TOUCHSCREEN);
        try {
            assertTrue("Android rechazó el toque inicial",inst.getUiAutomation().injectInputEvent(down,true));
            assertTrue("Android rechazó el fin del toque",inst.getUiAutomation().injectInputEvent(up,true));
        } finally {down.recycle();up.recycle();}
    }
    private void write(String name,String text) throws Exception { try(FileOutputStream stream=new FileOutputStream(new File(output,name))){stream.write(text.getBytes(StandardCharsets.UTF_8));} }
}
