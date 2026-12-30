export interface IE2e {
  framework: "playwright";
  // Módulo que será testado sobre os seus componentes. Sem moduleId, o gerador cobre todos os módulos do projeto.
  moduleId?: string;
}
