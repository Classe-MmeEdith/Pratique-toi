package net.classemadameedith.pratiquetoi;

import android.content.Intent;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import com.getcapacitor.Plugin;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import org.json.JSONArray;
import org.json.JSONObject;

/* Lecture à voix haute. La WebView d'Android n'a pas speechSynthesis : les boutons « Écouter » du site ne
   faisaient rien dans l'application. Ce plugin donne aux pages l'objet « PratiqueVoixNatif », qui utilise la
   synthèse vocale de la tablette ; commun/voix.js le présente comme un speechSynthesis ordinaire.
   L'objet est ajouté dans load(), donc avant le chargement de la première page. Il ne sait que lire du texte. */
@CapacitorPlugin(name = "Voix")
public class VoixPlugin extends Plugin {
    private final Handler principal = new Handler(Looper.getMainLooper());
    private final List<Runnable> attente = new ArrayList<>();
    private TextToSpeech tts;
    private boolean pret = false;
    private boolean echec = false;
    private int essais = 0;
    private volatile String langues = "[]";

    @Override
    public void load() {
        getBridge().getWebView().addJavascriptInterface(new Pont(), "PratiqueVoixNatif");
        demarrer();
    }

    private void demarrer() {
        echec = false;
        tts = new TextToSpeech(getContext(), statut -> principal.post(() -> {
            pret = statut == TextToSpeech.SUCCESS && tts != null;
            // Tablette lente ou qui vient de démarrer : le moteur n'est pas toujours prêt au premier essai.
            if (!pret && ++essais < 4) {
                if (tts != null) tts.shutdown();
                principal.postDelayed(this::demarrer, 1500);
                return;
            }
            essais = 0;
            echec = !pret;
            if (pret) {
                tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                    @Override public void onStart(String id) { signaler(id, "start", ""); }
                    @Override public void onDone(String id) { signaler(id, "end", ""); }
                    @Override public void onError(String id) { signaler(id, "error", "synthesis-failed"); }
                    @Override public void onError(String id, int code) { signaler(id, "error", "synthesis-failed"); }
                });
                JSONArray l = new JSONArray();
                for (String nom : new String[] { "fr-CA", "fr-FR", "en-CA", "en-US" }) if (disponible(Locale.forLanguageTag(nom))) l.put(nom);
                langues = l.toString();
                signaler("", "voix", "");
            }
            List<Runnable> l = new ArrayList<>(attente);
            attente.clear();
            for (Runnable r : l) r.run();
        }));
    }

    private boolean disponible(Locale l) {
        try { return tts.isLanguageAvailable(l) >= TextToSpeech.LANG_COUNTRY_AVAILABLE; } catch (Exception e) { return false; }
    }

    /* La région demandée, sinon la même langue d'une autre région (fr-CA → fr-FR). */
    private boolean choisirLangue(String demande) {
        Locale l = Locale.forLanguageTag(demande.replace('_', '-'));
        Locale[] essais = { l, "en".equals(l.getLanguage()) ? Locale.US : Locale.CANADA_FRENCH, "en".equals(l.getLanguage()) ? Locale.UK : Locale.FRANCE, new Locale(l.getLanguage()) };
        for (Locale x : essais) {
            if (x.getLanguage().equals(l.getLanguage()) && tts.setLanguage(x) >= TextToSpeech.LANG_AVAILABLE) return true;
        }
        return false;
    }

    private void parler(String id, String texte, String langue, float debit, float hauteur) {
        if (!pret) { signaler(id, "error", "synthesis-unavailable"); return; }
        if (!choisirLangue(langue)) { signaler(id, "error", "langue"); return; }
        tts.setSpeechRate(debit);
        tts.setPitch(hauteur);
        int max = TextToSpeech.getMaxSpeechInputLength() - 1;
        String t = texte.length() > max ? texte.substring(0, max) : texte;
        if (tts.speak(t, TextToSpeech.QUEUE_ADD, new Bundle(), id) != TextToSpeech.SUCCESS) signaler(id, "error", "synthesis-failed");
    }

    void arreter() {
        attente.clear();
        if (tts != null) try { tts.stop(); } catch (Exception ignored) { }
    }

    private void signaler(String id, String type, String detail) {
        String js = "window.__ptVoix&&window.__ptVoix(" + JSONObject.quote(id) + "," + JSONObject.quote(type) + "," + JSONObject.quote(detail) + ")";
        principal.post(() -> {
            WebView v = getBridge() == null ? null : getBridge().getWebView();
            if (v != null) v.evaluateJavascript(js, null);
        });
    }

    @Override
    protected void handleOnPause() { arreter(); }

    @Override
    protected void handleOnDestroy() {
        arreter();
        if (tts != null) tts.shutdown();
        tts = null;
        pret = false;
    }

    /* Méthodes appelées par la page (hors du fil principal). */
    private class Pont {
        @JavascriptInterface
        public void parler(String id, String texte, String langue, float debit, float hauteur) {
            if (id == null || texte == null) return;
            String l = langue == null || langue.isEmpty() ? "fr-CA" : langue;
            principal.post(() -> {
                Runnable r = () -> VoixPlugin.this.parler(id, texte, l, debit, hauteur);
                if (pret) { r.run(); return; }
                attente.add(r);
                // Moteur absent au premier essai (installé ou activé depuis) : réessayer.
                if (echec) demarrer();
            });
        }

        @JavascriptInterface
        public void arreter() { principal.post(VoixPlugin.this::arreter); }

        @JavascriptInterface
        public String langues() { return langues; }

        @JavascriptInterface
        public void reglages() {
            principal.post(() -> {
                try {
                    getActivity().startActivity(new Intent("com.android.settings.TTS_SETTINGS"));
                } catch (Exception e) {
                    try { getActivity().startActivity(new Intent(android.provider.Settings.ACTION_SETTINGS)); } catch (Exception ignored) { }
                }
            });
        }
    }
}
