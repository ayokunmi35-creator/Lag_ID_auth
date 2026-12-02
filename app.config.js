module.exports = ({config}) => ({
  ...config, name:'LagID Auth', slug:'lagid-auth', version:'1.0.0', orientation:'portrait',
  icon:'./assets/icon.png', scheme:'lagidauth', userInterfaceStyle:'light', platforms:['android'],
  android:{package:'com.lagidauth.mobile',allowBackup:false,adaptiveIcon:{foregroundImage:'./assets/brand-mark.png',backgroundColor:'#FFFFFF'}},
  plugins:[['expo-splash-screen',{image:'./assets/brand-mark.png',imageWidth:240,resizeMode:'contain',backgroundColor:'#FFFFFF'}],['expo-camera',{cameraPermission:'Allow LagID Auth to scan QR codes.',recordAudioAndroid:false}],
    'expo-secure-store','expo-local-authentication',
    ['expo-build-properties',{android:{minSdkVersion:30,usesCleartextTraffic:process.env.LAGID_AUTH_LOCAL_HTTP==='1'}}]]
});
