// Champ de saisie ANIMED : celui de React Native, avec une longueur maximale par défaut
// (un champ peut toujours fixer la sienne avec maxLength). Évite les textes géants envoyés au serveur.
import { ComponentProps } from 'react';
import { TextInput as RNTextInput } from 'react-native';
import { TEXT_MAX } from '../lib/security';

export function TextInput(props: ComponentProps<typeof RNTextInput>) {
  return <RNTextInput maxLength={TEXT_MAX} {...props} />;
}
