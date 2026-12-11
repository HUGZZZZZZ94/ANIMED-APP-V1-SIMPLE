// Interrupteur aux couleurs ANIMED : pastille blanche, piste rouge (ou verte si demandé) quand activé, beige sinon.
// Sur le web, l'interrupteur par défaut a une pastille bleu-vert : on la force en blanc.
import { Platform, Switch as RNSwitch, type SwitchProps } from 'react-native';
import { colors } from '../theme';

const OFF = '#D9CDB3';

export function Switch(props: SwitchProps) {
  const web = Platform.OS === 'web' ? ({ activeThumbColor: colors.white } as object) : {};
  return (
    <RNSwitch
      thumbColor={colors.white}
      ios_backgroundColor={OFF}
      {...web}
      {...props}
      trackColor={{ false: OFF, true: colors.red, ...props.trackColor }}
    />
  );
}
