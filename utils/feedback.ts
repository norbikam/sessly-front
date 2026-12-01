export type DialogTone = 'info' | 'success' | 'error';

export type AlertAction = {
  label: string;
  style?: 'primary' | 'cancel' | 'destructive';
  onPress?: () => void;
};

type AlertRequest = {
  id: number;
  kind: 'alert';
  title: string;
  message?: string;
  tone: DialogTone;
  actions: AlertAction[];
  resolve: () => void;
};

type ConfirmRequest = {
  id: number;
  kind: 'confirm';
  title: string;
  message?: string;
  confirmText: string;
  cancelText: string;
  destructive: boolean;
  resolve: (value: boolean) => void;
};

type PasswordRequest = {
  id: number;
  kind: 'password';
  title: string;
  message?: string;
  confirmText: string;
  cancelText: string;
  resolve: (value: string | null) => void;
};

export type DialogRequest = AlertRequest | ConfirmRequest | PasswordRequest;

export type ToastItem = {
  id: number;
  title: string;
  message?: string;
  tone: DialogTone;
};

type Host = {
  pushDialog: (request: DialogRequest) => void;
  pushToast: (toast: ToastItem) => void;
};

let host: Host | null = null;
let nextId = 1;
const queue: Array<(target: Host) => void> = [];

export function registerFeedbackHost(next: Host | null) {
  host = next;
  if (!next) return;
  const pending = queue.splice(0, queue.length);
  pending.forEach((job) => job(next));
}

function dispatch(job: (target: Host) => void) {
  if (host) job(host);
  else queue.push(job);
}

function toneFromTitle(title: string): DialogTone {
  if (/błąd|error|nie uda/i.test(title)) return 'error';
  if (/gotowe|sukces|wysłan|zapis/i.test(title)) return 'success';
  return 'info';
}

export function showAlert(options: {
  title: string;
  message?: string;
  tone?: DialogTone;
  actions?: AlertAction[];
}): Promise<void> {
  return new Promise((resolve) => {
    dispatch((target) => {
      target.pushDialog({
        id: nextId++,
        kind: 'alert',
        title: options.title,
        message: options.message,
        tone: options.tone || toneFromTitle(options.title),
        actions: options.actions?.length
          ? options.actions
          : [{ label: 'OK', style: 'primary' }],
        resolve,
      });
    });
  });
}

export function confirm(options: {
  title: string;
  message?: string;
  confirmText?: string;
  cancelText?: string;
  destructive?: boolean;
}): Promise<boolean> {
  return new Promise((resolve) => {
    dispatch((target) => {
      target.pushDialog({
        id: nextId++,
        kind: 'confirm',
        title: options.title,
        message: options.message,
        confirmText: options.confirmText || 'OK',
        cancelText: options.cancelText || 'Anuluj',
        destructive: Boolean(options.destructive),
        resolve,
      });
    });
  });
}

export function askPassword(options: {
  title: string;
  message?: string;
  confirmText?: string;
  cancelText?: string;
}): Promise<string | null> {
  return new Promise((resolve) => {
    dispatch((target) => {
      target.pushDialog({
        id: nextId++,
        kind: 'password',
        title: options.title,
        message: options.message,
        confirmText: options.confirmText || 'Potwierdź',
        cancelText: options.cancelText || 'Anuluj',
        resolve,
      });
    });
  });
}

export function toast(title: string, message?: string, tone?: DialogTone) {
  dispatch((target) => {
    target.pushToast({
      id: nextId++,
      title,
      message,
      tone: tone || toneFromTitle(title),
    });
  });
}

/** Modal replacement for Alert.alert. Works on web and native. */
export function notify(title: string, message?: string, onDismiss?: () => void) {
  void showAlert({ title, message }).then(() => onDismiss?.());
}
