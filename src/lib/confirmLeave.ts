// Avertit avant de quitter un écran dont la saisie n'est pas enregistrée
// (bouton retour, geste de retour, onglet du bas, fermeture de l'onglet du navigateur).
import { useCallback, useState } from 'react';
import { usePreventRemove } from 'expo-router';
import { showAlert } from './dialog';

export function useConfirmLeave(dirty: boolean) {
  const [leaving, setLeaving] = useState(false);
  const disablePrevention = usePreventRemove(dirty && !leaving, ({ repeat }) => {
    showAlert('Quitter sans enregistrer ?', 'Tes modifications ne seront pas enregistrées.', [
      { text: 'Rester', style: 'cancel' },
      { text: 'Quitter', style: 'destructive', onPress: () => { setLeaving(true); repeat(); } },
    ]);
  });
  // À appeler juste avant de quitter après un enregistrement : pas d'avertissement.
  return useCallback(() => { setLeaving(true); disablePrevention(); }, [disablePrevention]);
}
