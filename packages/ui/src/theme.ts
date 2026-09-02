/**
 * Tema Antena1 — PLACEHOLDER.
 *
 * Não há brand book disponível ainda. Paleta proposta abaixo (azul profundo +
 * ciano, remetendo a fibra óptica/conectividade). Assim que o brand book
 * oficial existir, atualizar apenas este arquivo — nenhum componente/tela
 * deve referenciar cores fora daqui.
 */

export const palette = {
  blue900: "#0A2A43",
  blue700: "#0F3D63",
  blue500: "#155787",
  blue300: "#4C8FBD",
  cyan500: "#17B9C7",
  cyan300: "#6FDCE4",
  amber500: "#F2A93C",
  red500: "#E5484D",
  green500: "#2FB170",
  gray900: "#14181F",
  gray700: "#31394A",
  gray500: "#6B7280",
  gray300: "#D0D5DD",
  gray100: "#F2F4F7",
  white: "#FFFFFF",
  black: "#000000",
} as const;

export interface ThemeColors {
  background: string;
  surface: string;
  text: string;
  textMuted: string;
  border: string;
  primary: string;
  primaryText: string;
  accent: string;
  success: string;
  warning: string;
  danger: string;
  // classificação de lead scoring
  quente: string;
  morno: string;
  frio: string;
}

export const lightColors: ThemeColors = {
  background: palette.white,
  surface: palette.gray100,
  text: palette.gray900,
  textMuted: palette.gray500,
  border: palette.gray300,
  primary: palette.blue700,
  primaryText: palette.white,
  accent: palette.cyan500,
  success: palette.green500,
  warning: palette.amber500,
  danger: palette.red500,
  quente: palette.red500,
  morno: palette.amber500,
  frio: palette.blue300,
};

export const darkColors: ThemeColors = {
  background: palette.gray900,
  surface: palette.blue900,
  text: palette.white,
  textMuted: palette.gray300,
  border: palette.blue700,
  primary: palette.cyan500,
  primaryText: palette.gray900,
  accent: palette.cyan300,
  success: palette.green500,
  warning: palette.amber500,
  danger: palette.red500,
  quente: palette.red500,
  morno: palette.amber500,
  frio: palette.cyan300,
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;

export const radii = {
  sm: 6,
  md: 10,
  lg: 16,
  pill: 999,
} as const;

export const typography = {
  fontFamily: undefined, // usa a fonte padrão da plataforma até definirmos a tipografia da marca
  size: {
    xs: 12,
    sm: 14,
    md: 16,
    lg: 20,
    xl: 24,
    xxl: 32,
  },
} as const;

/** Área mínima de toque recomendada (acessibilidade, seção 7 do briefing). */
export const MIN_TOUCH_TARGET = 44;
