// Validation des formulaires : les champs obligatoires (libellé terminé par « * ») restés vides
// passent en rouge avec « Champ obligatoire », et l'écran défile jusqu'au premier.
//
// Utilisation dans un écran :
//   const { show, reveal, reset, scrollRef, contentRef, context } = useFormValidation();
//   <ScrollView ref={scrollRef}><FormValidation form={context}><View ref={contentRef}>…champs…</View></FormValidation></ScrollView>
//   à l'envoi : if (manque quelque chose) { reveal(); return; }
// Les champs (Field, SelectField, MultiSelectField) s'enregistrent eux-mêmes avec useRequiredField.
import { createContext, ReactNode, RefObject, useCallback, useContext, useEffect, useId, useMemo, useRef, useState } from 'react';
import { HostInstance, ScrollViewInstance, Text } from 'react-native';
import { colors } from '../theme';

type Entry = { ref: RefObject<HostInstance | null>; missing: boolean };
type Form = {
  show: boolean;
  registry: Map<string, Entry>;
  scrollRef: RefObject<ScrollViewInstance | null>;
  contentRef: RefObject<HostInstance | null>;
  reveal: () => void;
  reset: () => void;
};

const FormCtx = createContext<Form | null>(null);

export function useFormValidation() {
  const [show, setShow] = useState(false);
  const [registry] = useState(() => new Map<string, Entry>());
  const scrollRef = useRef<ScrollViewInstance>(null);
  const contentRef = useRef<HostInstance>(null);

  // Affiche les erreurs puis fait défiler jusqu'au champ manquant le plus haut.
  const reveal = useCallback(() => {
    setShow(true);
    const content = contentRef.current;
    const targets = [...registry.values()].filter((e) => e.missing && e.ref.current);
    if (!content || targets.length === 0) return;
    let best = Infinity;
    let pending = targets.length;
    const done = () => {
      pending -= 1;
      if (pending === 0 && best < Infinity) scrollRef.current?.scrollTo({ y: Math.max(0, best - 24), animated: true });
    };
    targets.forEach((t) => t.ref.current!.measureLayout(content, (_x: number, y: number) => { best = Math.min(best, y); done(); }, done));
  }, [registry]);

  const reset = useCallback(() => setShow(false), []);
  const context = useMemo(() => ({ show, registry, scrollRef, contentRef, reveal, reset }), [show, registry, reveal, reset]);
  return { show, reveal, reset, scrollRef, contentRef, context };
}

export function FormValidation({ form, children }: { form: Form; children: ReactNode }) {
  return <FormCtx.Provider value={form}>{children}</FormCtx.Provider>;
}

// Pour un champ : `error` vaut true si le champ est obligatoire, vide, et que les erreurs sont affichées.
export function useRequiredField(label: string, empty: boolean) {
  const form = useContext(FormCtx);
  const ref = useRef<HostInstance>(null);
  const id = useId();
  const required = label.trim().endsWith('*');
  const missing = required && empty;
  useEffect(() => {
    if (!form) return;
    form.registry.set(id, { ref, missing });
    return () => { form.registry.delete(id); };
  }, [form, id, missing]);
  return { ref, error: !!form?.show && missing };
}

export const RequiredHint = ({ show }: { show: boolean }) =>
  show ? <Text style={{ color: colors.red, fontSize: 12, marginTop: 4 }}>Champ obligatoire</Text> : null;
