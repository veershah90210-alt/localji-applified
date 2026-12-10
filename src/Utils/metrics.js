import { Dimensions } from 'react-native';

const { width, height } = Dimensions.get('window');

const metrics = {
  WIDTH: width,
  HEIGHT: height,
  marginHorizontal: 20,
  marginVertical: 15,
  paddingHorizontal: 16,
  paddingVertical: 12,
  borderRadius: 15,
  cardRadius: 15,
  inputRadius: 12,
  buttonRadius: 25,
  iconSmall: 18,
  iconMedium: 24,
  iconLarge: 32,
  avatarSmall: 40,
  avatarMedium: 64,
  avatarLarge: 90,
};

export default metrics;
