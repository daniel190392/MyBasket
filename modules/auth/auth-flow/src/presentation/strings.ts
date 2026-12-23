import type { InlineErrorCode } from './submitErrorKind';
import type {
  ConfirmationFieldError,
  CredentialsFieldError,
  RegistrationFieldError,
  ResetPasswordFieldError,
} from '../domain/validation';

// Default language follows the design reference (Spanish).
const submitErrors = {
  'invalid-credentials': 'Email o contraseña incorrectos',
  'user-not-confirmed': 'Tu cuenta aún no está confirmada',
  'session-expired': 'Tu sesión caducó. Inicia sesión de nuevo',
  'invalid-request': 'No pudimos procesar la solicitud. Inténtalo de nuevo',
  'email-already-in-use': 'Ya existe una cuenta con este email',
  'weak-password':
    'La contraseña debe tener al menos 8 caracteres, con mayúscula, minúscula y número',
  'invalid-code': 'El código es incorrecto',
  'expired-code': 'El código caducó. Solicita uno nuevo',
  'too-many-requests': 'Demasiados intentos. Inténtalo más tarde',
} satisfies Record<InlineErrorCode, string>;

// The dialog of a failed submit that is not about the data. The connection
// text is not here: it comes from `connectionErrorCopy` through
// `PConnectionError`.
export const authErrorDialogStrings = {
  serverTitle: 'Algo ha fallado',
  serverMessage: 'No es culpa tuya. Inténtalo de nuevo en unos minutos.',
  detail: 'No se pudo enviar. Lo que escribiste sigue aquí.',
  retry: 'Reintentar',
  cancel: 'Cancelar',
} as const;

export const loginStrings = {
  title: 'Iniciar sesión',
  emailLabel: 'Email',
  passwordLabel: 'Contraseña',
  submit: 'Iniciar sesión',
  forgotPassword: 'Olvidé mi contraseña',
  signUpPrompt: '¿No tienes cuenta?',
  signUp: 'Regístrate',
  passwordChanged: 'Contraseña cambiada. Ya puedes iniciar sesión',
  logoLabel: 'MyBasket',
  fieldErrors: {
    required: 'Este campo es obligatorio',
    'invalid-email': 'Ingresa un email válido',
  } satisfies Record<CredentialsFieldError, string>,
  submitErrors,
} as const;

export const registerStrings = {
  title: 'Crea tu cuenta',
  emailLabel: 'Email',
  passwordLabel: 'Contraseña',
  confirmPasswordLabel: 'Confirmar contraseña',
  displayNameLabel: 'Nombre',
  submit: 'Registrarse',
  signInPrompt: '¿Ya tienes cuenta?',
  signIn: 'Inicia sesión',
  logoLabel: 'MyBasket',
  fieldErrors: {
    ...loginStrings.fieldErrors,
    'weak-password': submitErrors['weak-password'],
    'passwords-mismatch': 'Las contraseñas no coinciden',
  } satisfies Record<RegistrationFieldError, string>,
  submitErrors,
} as const;

export const recoveryStrings = {
  title: 'Recupera tu contraseña',
  description:
    'Ingresa tu email y te enviaremos un código para crear una nueva contraseña',
  emailLabel: 'Email',
  submit: 'Enviar código',
  backToSignIn: 'Volver a iniciar sesión',
  logoLabel: 'MyBasket',
  fieldErrors: loginStrings.fieldErrors,
  submitErrors,
} as const;

export const confirmationStrings = {
  title: 'Confirma tu email',
  description: 'Ingresa el código de 6 dígitos que enviamos a',
  codeLabel: 'Código',
  submit: 'Confirmar',
  resend: 'Reenviar código',
  resendIn: 'Reenviar código en',
  resentMessage: 'Te enviamos un nuevo código',
  backToSignIn: 'Volver a iniciar sesión',
  logoLabel: 'MyBasket',
  fieldErrors: {
    required: 'Este campo es obligatorio',
    'invalid-code-format': 'Ingresa el código de 6 dígitos',
  } satisfies Record<ConfirmationFieldError, string>,
  submitErrors,
} as const;

export const resetPasswordStrings = {
  title: 'Crea una nueva contraseña',
  description: 'Si existe una cuenta con este email, enviamos un código a',
  codeLabel: confirmationStrings.codeLabel,
  newPasswordLabel: 'Nueva contraseña',
  confirmPasswordLabel: 'Confirmar contraseña',
  submit: 'Cambiar contraseña',
  resend: confirmationStrings.resend,
  resendIn: confirmationStrings.resendIn,
  resentMessage: confirmationStrings.resentMessage,
  backToSignIn: 'Volver a iniciar sesión',
  logoLabel: 'MyBasket',
  fieldErrors: {
    ...confirmationStrings.fieldErrors,
    'weak-password': submitErrors['weak-password'],
    'passwords-mismatch': 'Las contraseñas no coinciden',
  } satisfies Record<ResetPasswordFieldError, string>,
  submitErrors,
} as const;

export const passwordInputStrings = {
  show: 'Mostrar contraseña',
  hide: 'Ocultar contraseña',
} as const;
