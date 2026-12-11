// Boîte de dialogue qui fonctionne partout.
// Sur iPhone et Android : la fenêtre native (Alert). Dans le navigateur, Alert.alert n'affiche rien :
// on utilise alors window.alert (simple message) ou window.confirm (quand il y a un choix à faire).
import { Alert, AlertButton, Platform } from 'react-native';

export function showAlert(title: string, message?: string, buttons?: AlertButton[]) {
  if (Platform.OS !== 'web') {
    Alert.alert(title, message, buttons);
    return;
  }
  const text = message ? `${title}\n\n${message}` : title;
  const actions = (buttons ?? []).filter((b) => b.style !== 'cancel');
  const cancel = (buttons ?? []).find((b) => b.style === 'cancel');
  if (buttons && buttons.length > 1 && actions.length > 0) {
    // Choix : OK = première action, Annuler = bouton d'annulation.
    if (window.confirm(text)) actions[0].onPress?.();
    else cancel?.onPress?.();
  } else {
    window.alert(text);
    actions[0]?.onPress?.();
  }
}
