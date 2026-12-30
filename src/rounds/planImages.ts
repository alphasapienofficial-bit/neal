// Photos for the curated plan cards, one per plan in CURATED order: a set of men and a set of women.
// Cards show the set that matches the sex in your details (men when it isn't set).
import { ImageSourcePropType } from 'react-native';

declare const require: (p: string) => ImageSourcePropType;

export const MEN: ImageSourcePropType[] = [
  require('../../assets/plans/m01.jpg'),
  require('../../assets/plans/m02.jpg'),
  require('../../assets/plans/m03.jpg'),
  require('../../assets/plans/m04.jpg'),
  require('../../assets/plans/m05.jpg'),
  require('../../assets/plans/m06.jpg'),
  require('../../assets/plans/m07.jpg'),
  require('../../assets/plans/m08.jpg'),
  require('../../assets/plans/m09.jpg'),
  require('../../assets/plans/m10.jpg'),
  require('../../assets/plans/m11.jpg'),
  require('../../assets/plans/m12.jpg'),
  require('../../assets/plans/m13.jpg'),
  require('../../assets/plans/m14.jpg'),
  require('../../assets/plans/m15.jpg'),
  require('../../assets/plans/m16.jpg'),
  require('../../assets/plans/m17.jpg'),
  require('../../assets/plans/m18.jpg'),
  require('../../assets/plans/m19.jpg'),
  require('../../assets/plans/m20.jpg'),
  require('../../assets/plans/m21.jpg'),
  require('../../assets/plans/m22.jpg'),
  require('../../assets/plans/m23.jpg'),
  require('../../assets/plans/m24.jpg'),
  require('../../assets/plans/m25.jpg'),
  require('../../assets/plans/m26.jpg'),
  require('../../assets/plans/m27.jpg'),
  require('../../assets/plans/m28.jpg'),
];
export const WOMEN: ImageSourcePropType[] = [
  require('../../assets/plans/w01.jpg'),
  require('../../assets/plans/w02.jpg'),
  require('../../assets/plans/w03.jpg'),
  require('../../assets/plans/w04.jpg'),
  require('../../assets/plans/w05.jpg'),
  require('../../assets/plans/w06.jpg'),
  require('../../assets/plans/w07.jpg'),
  require('../../assets/plans/w08.jpg'),
  require('../../assets/plans/w09.jpg'),
  require('../../assets/plans/w10.jpg'),
  require('../../assets/plans/w11.jpg'),
  require('../../assets/plans/w12.jpg'),
  require('../../assets/plans/w13.jpg'),
  require('../../assets/plans/w14.jpg'),
  require('../../assets/plans/w15.jpg'),
  require('../../assets/plans/w16.jpg'),
  require('../../assets/plans/w17.jpg'),
  require('../../assets/plans/w18.jpg'),
  require('../../assets/plans/w19.jpg'),
  require('../../assets/plans/w20.jpg'),
  require('../../assets/plans/w21.jpg'),
  require('../../assets/plans/w22.jpg'),
  require('../../assets/plans/w23.jpg'),
  require('../../assets/plans/w24.jpg'),
  require('../../assets/plans/w25.jpg'),
  require('../../assets/plans/w26.jpg'),
  require('../../assets/plans/w27.jpg'),
  require('../../assets/plans/w28.jpg'),
];

export const planPhoto = (i: number, sex?: 'male' | 'female') => (sex === 'female' ? WOMEN : MEN)[i] || null;

// People cut out of their background (from a green-screen sheet), drawn over the card's colour and glow.
// Only some plans have one so far; the rest use the photos above.
export const CUT_MEN: (ImageSourcePropType | null)[] = [
  require('../../assets/cut/m01.png'),
  require('../../assets/cut/m02.png'),
  require('../../assets/cut/m03.png'),
  require('../../assets/cut/m04.png'),
  require('../../assets/cut/m05.png'),
  require('../../assets/cut/m06.png'),
  require('../../assets/cut/m07.png'),
  require('../../assets/cut/m08.png'),
];
export const CUT_WOMEN: (ImageSourcePropType | null)[] = [];
export const planCut = (i: number, sex?: 'male' | 'female') => (sex === 'female' ? CUT_WOMEN : CUT_MEN)[i] || null;
