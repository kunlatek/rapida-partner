export enum EDataType {
  NODATA = "nodata",
  TEXT = "text",
  NUMBER = "number",
  PASSWORD = "password",
  EMAIL = "email",
  // Cor em hexadecimal de 6 dígitos ("#RRGGBB"): seletor de cor no form e
  // amostra da cor na list/detail.
  COLOR = "color",
  DATE = "date",
  WYSIWYG = "wysiwyg",
  // Texto em markdown puro: o valor armazenado é a string markdown (não HTML,
  // ao contrário de WYSIWYG). Editor com preview no form; não exige
  // storageConfig.
  MARKDOWN = "markdown",
  TIME = "time",
  FILE = "file",
  ARRAY = "array",
  CHAR = "char",
  NCHAR = "nchar",
  VARCHAR = "varchar",
  VARCHAR2 = "varchar2",
  NVARCHAR = "nvarchar",
  LONGTEXT = "longtext",
  CLOB = "clob",
  NCLOB = "nclob",
  DECIMAL = "decimal",
  // Valor monetário: armazenado como número decimal (2 casas), exibido/mascarado
  // como moeda (BRL por padrão) no form, list, detail, card e kanban.
  CURRENCY = "currency",
  NUMERIC = "numeric",
  INTEGER = "integer",
  FLOAT = "float",
  DOUBLE = "double",
  REAL = "real",
  TIMESTAMP = "timestamp",
  DATETIME = "datetime",
  DATETIME2 = "datetime2",
  UNIQUEIDENTIFIER = "uniqueidentifier",
  BOOLEAN = "boolean",
}