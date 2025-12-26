module.exports = {
  dependency: {
    platforms: {
      android: {
        sourceDir: '../android/',
        packageImportPath: 'import com.rnmediacompressor.RnMediaCompressorPackage;',
      },
      ios: {
        podspecPath: '../react-native-rn-media-compressor.podspec',
      },
    },
  },
};
