package com.cotuongup.game;

import android.content.Context;
import android.util.Base64;
import java.nio.charset.StandardCharsets;
import java.security.KeyFactory;
import java.security.Signature;
import java.security.spec.X509EncodedKeySpec;
import org.json.JSONObject;

final class PremiumEntitlements {
    private static final String PREFS="verified_subscription";
    private static String debugTier="free";
    static boolean configured(){return BuildConfig.PREMIUM_VERIFY_URL.startsWith("https://")&&!BuildConfig.PREMIUM_PUBLIC_KEY.isEmpty();}
    static String normalizeTier(String raw){
        if("standard".equals(raw))return "standard";
        if("king".equals(raw))return "king";
        return "free";
    }
    private static final String DEBUG_PREFS="debug_subscription_test";
    private static boolean debugLoaded=false;
    // Gói thử chỉ dùng cho bản debug; lưu lại để tắt/mở app không bị về Miễn phí.
    static synchronized String getDebugTier(Context context){
        if(!debugLoaded){debugTier=normalizeTier(context.getSharedPreferences(DEBUG_PREFS,0).getString("tier","free"));debugLoaded=true;}
        return debugTier;
    }
    static synchronized void setDebugTier(Context context,String raw){
        debugTier=normalizeTier(raw);debugLoaded=true;
        context.getSharedPreferences(DEBUG_PREFS,0).edit().putString("tier",debugTier).apply();
    }
    static synchronized boolean effectiveHasTier(Context context,String requiredTier){
        if("free".equals(requiredTier))return true;
        String current=BuildConfig.DEBUG?getDebugTier(context):tier(context);
        if("king".equals(current))return true;
        return "standard".equals(current)&&"standard".equals(requiredTier);
    }
    static String tierFromBasePlanId(String basePlanId){
        String id=basePlanId==null?"":basePlanId.toLowerCase();
        if(id.startsWith("tieu-chuan")||id.startsWith("tieuchuan")||id.startsWith("standard"))return "standard";
        return "king";
    }
    static synchronized String tier(Context context){
        if(!configured())return "free";
        String token=context.getSharedPreferences(PREFS,0).getString("token","");
        try {
            JSONObject claims=validateClaims(context,token);
            String t=claims.optString("tier","king");
            return "standard".equals(t)?"standard":"king";
        }catch(Exception ignored){return "free";}
    }
    static synchronized boolean hasTier(Context context,String requiredTier){
        if("free".equals(requiredTier))return true;
        String current=tier(context);
        if("king".equals(current))return true;
        return "standard".equals(current)&&"standard".equals(requiredTier);
    }
    static synchronized boolean active(Context context){
        return !"free".equals(tier(context));
    }
    static void validate(Context context,String token)throws Exception{
        validateClaims(context,token);
    }
    static JSONObject validateClaims(Context context,String token)throws Exception{
        String[] parts=token.split("\\.");if(parts.length!=3)throw new Exception("Malformed entitlement");
        JSONObject header=new JSONObject(new String(Base64.decode(parts[0],Base64.URL_SAFE|Base64.NO_WRAP),StandardCharsets.UTF_8));
        if(!"RS256".equals(header.optString("alg")))throw new Exception("Unsupported signature");
        byte[] key=Base64.decode(BuildConfig.PREMIUM_PUBLIC_KEY,Base64.DEFAULT);
        Signature verifier=Signature.getInstance("SHA256withRSA");
        verifier.initVerify(KeyFactory.getInstance("RSA").generatePublic(new X509EncodedKeySpec(key)));
        verifier.update((parts[0]+"."+parts[1]).getBytes(StandardCharsets.US_ASCII));
        if(!verifier.verify(Base64.decode(parts[2],Base64.URL_SAFE|Base64.NO_WRAP)))throw new Exception("Invalid signature");
        JSONObject claims=new JSONObject(new String(Base64.decode(parts[1],Base64.URL_SAFE|Base64.NO_WRAP),StandardCharsets.UTF_8));
        long now=System.currentTimeMillis()/1000,issued=claims.getLong("iat"),expires=claims.getLong("exp");
        if(!context.getPackageName().equals(claims.optString("aud"))||!BuildConfig.PREMIUM_PRODUCT_ID.equals(claims.optString("productId"))||!"coup-play-verifier".equals(claims.optString("iss"))||now<issued-300||now>=expires||expires-issued>86400)throw new Exception("Expired or invalid entitlement");
        return claims;
    }
    static synchronized void save(Context context,String token)throws Exception{validate(context,token);context.getSharedPreferences(PREFS,0).edit().putString("token",token).apply();}
    static synchronized void clear(Context context){context.getSharedPreferences(PREFS,0).edit().clear().apply();}
}
