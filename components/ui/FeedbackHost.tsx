import React, { useEffect, useRef, useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  DialogRequest,
  registerFeedbackHost,
  ToastItem,
} from '../../utils/feedback';

const TOAST_MS = 4200;

export function FeedbackHost() {
  const [dialog, setDialog] = useState<DialogRequest | null>(null);
  const queueRef = useRef<DialogRequest[]>([]);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [password, setPassword] = useState('');

  useEffect(() => {
    registerFeedbackHost({
      pushDialog: (request) => {
        setDialog((current) => {
          if (current) {
            queueRef.current.push(request);
            return current;
          }
          return request;
        });
      },
      pushToast: (item) => {
        setToasts((current) => [...current, item]);
      },
    });
    return () => registerFeedbackHost(null);
  }, []);

  useEffect(() => {
    if (!toasts.length) return undefined;
    const timer = setTimeout(() => {
      setToasts((current) => current.slice(1));
    }, TOAST_MS);
    return () => clearTimeout(timer);
  }, [toasts]);

  const closeDialog = (request: DialogRequest, result?: boolean | string | null) => {
    if (request.kind === 'confirm') request.resolve(Boolean(result));
    else if (request.kind === 'password') request.resolve(typeof result === 'string' ? result : null);
    else request.resolve();
    setPassword('');
    setDialog(queueRef.current.shift() || null);
  };

  return (
    <View pointerEvents="box-none" style={styles.host}>
      <View pointerEvents="box-none" style={styles.toastStack}>
        {toasts.map((item) => (
          <Pressable
            key={item.id}
            style={[styles.toast, item.tone === 'error' ? styles.toastError : item.tone === 'success' ? styles.toastSuccess : styles.toastInfo]}
            onPress={() => setToasts((current) => current.filter((toast) => toast.id !== item.id))}
          >
            <Text style={styles.toastTitle}>{item.title}</Text>
            {item.message ? <Text style={styles.toastMessage}>{item.message}</Text> : null}
          </Pressable>
        ))}
      </View>

      <Modal
        transparent
        visible={Boolean(dialog)}
        animationType="fade"
        onRequestClose={() => {
          if (!dialog) return;
          if (dialog.kind === 'confirm' || dialog.kind === 'password') closeDialog(dialog, false);
          else closeDialog(dialog);
        }}
      >
        <View style={styles.overlay}>
          {dialog ? (
            <View style={styles.dialog}>
              <Text style={styles.title}>{dialog.title}</Text>
              {dialog.message ? <Text style={styles.message}>{dialog.message}</Text> : null}
              {dialog.kind === 'password' ? (
                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry
                  placeholder="Hasło"
                  placeholderTextColor="#94A3B8"
                  autoCapitalize="none"
                  style={styles.input}
                />
              ) : null}
              <View style={styles.actions}>
                {dialog.kind === 'alert'
                  ? dialog.actions.map((action) => (
                    <Pressable
                      key={action.label}
                      style={[
                        styles.button,
                        action.style === 'cancel' ? styles.buttonSecondary : styles.buttonPrimary,
                        action.style === 'destructive' && styles.buttonDanger,
                      ]}
                      onPress={() => {
                        action.onPress?.();
                        closeDialog(dialog);
                      }}
                    >
                      <Text style={action.style === 'cancel' ? styles.buttonSecondaryText : styles.buttonPrimaryText}>
                        {action.label}
                      </Text>
                    </Pressable>
                  ))
                  : (
                    <>
                      <Pressable
                        style={[styles.button, styles.buttonSecondary]}
                        onPress={() => closeDialog(dialog, false)}
                      >
                        <Text style={styles.buttonSecondaryText}>{dialog.cancelText}</Text>
                      </Pressable>
                      <Pressable
                        style={[styles.button, dialog.kind === 'confirm' && dialog.destructive ? styles.buttonDanger : styles.buttonPrimary]}
                        onPress={() => {
                          if (dialog.kind === 'password') {
                            const value = password.trim();
                            if (!value) return;
                            closeDialog(dialog, value);
                            return;
                          }
                          closeDialog(dialog, true);
                        }}
                      >
                        <Text style={styles.buttonPrimaryText}>{dialog.confirmText}</Text>
                      </Pressable>
                    </>
                  )}
              </View>
            </View>
          ) : null}
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  host: {
    ...StyleSheet.absoluteFill,
    zIndex: 2000,
    elevation: 2000,
  },
  toastStack: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 54 : 16,
    left: 16,
    right: 16,
    gap: 8,
    alignItems: 'center',
  },
  toast: {
    width: '100%',
    maxWidth: 480,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 12,
    minHeight: 44,
  },
  toastInfo: { backgroundColor: '#1E293B' },
  toastSuccess: { backgroundColor: '#047857' },
  toastError: { backgroundColor: '#B91C1C' },
  toastTitle: { color: '#fff', fontWeight: '800', fontSize: 15 },
  toastMessage: { color: '#F8FAFC', marginTop: 4, fontSize: 14, lineHeight: 20 },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  dialog: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 22,
    width: '100%',
    maxWidth: 440,
  },
  title: { fontSize: 18, fontWeight: '800', color: '#0F172A' },
  message: { marginTop: 8, fontSize: 15, lineHeight: 22, color: '#475569' },
  input: {
    marginTop: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    minHeight: 48,
    paddingHorizontal: 14,
    fontSize: 16,
    color: '#0F172A',
  },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 18 },
  button: {
    flexGrow: 1,
    minHeight: 48,
    minWidth: 120,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  buttonPrimary: { backgroundColor: '#7C3AED' },
  buttonDanger: { backgroundColor: '#DC2626' },
  buttonSecondary: { backgroundColor: '#F1F5F9' },
  buttonPrimaryText: { color: '#fff', fontWeight: '800', fontSize: 15 },
  buttonSecondaryText: { color: '#334155', fontWeight: '800', fontSize: 15 },
});
