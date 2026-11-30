module.exports = ({config}) => ({
  ...config, name:'LagID Auth', slug:'lagid-auth', version:'1.0.0', orientation:'portrait',
  scheme:'lagidauth', userInterfaceStyle:'light', platforms:['android'],
  android:{package:'com.lagidauth.mobile',allowBackup:false},
  plugins:[['expo-camera',{cameraPermission:'Allow LagID Auth to scan QR codes.',recordAudioAndroid:false}],
    ['expo-image-picker',{photosPermission:'Allow LagID Auth to read a selected QR screenshot.',cameraPermission:false,microphonePermission:false}],
    'expo-secure-store','expo-local-authentication',
    ['expo-build-properties',{android:{minSdkVersion:30,usesCleartextTraffic:process.env.LAGID_AUTH_LOCAL_HTTP==='1'}}]]
});
