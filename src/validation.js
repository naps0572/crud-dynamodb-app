const MAX_TEXT = 120;

export function parseJson(body) {
  if (!body) return {};

  try {
    return JSON.parse(body);
  } catch {
    const error = new Error("El cuerpo de la solicitud debe ser JSON valido.");
    error.statusCode = 400;
    throw error;
  }
}

export function validateItem(input, { partial = false } = {}) {
  const errors = [];
  const item = {};

  readText(input, item, errors, "name", "nombre", { required: !partial, min: 3 });
  readText(input, item, errors, "category", "categoria", { required: !partial, min: 2 });
  readText(input, item, errors, "description", "descripcion", { required: false, min: 0, max: 500 });

  if (input.price !== undefined || !partial) {
    const price = Number(input.price);
    if (!Number.isFinite(price) || price < 0) {
      errors.push("El precio debe ser un numero mayor o igual a cero.");
    } else {
      item.price = Number(price.toFixed(2));
    }
  }

  if (input.stock !== undefined || !partial) {
    const stock = Number(input.stock);
    if (!Number.isInteger(stock) || stock < 0) {
      errors.push("El stock debe ser un numero entero mayor o igual a cero.");
    } else {
      item.stock = stock;
    }
  }

  if (errors.length > 0) {
    const error = new Error(errors.join(" "));
    error.statusCode = 400;
    throw error;
  }

  return item;
}

function readText(input, item, errors, field, label, options) {
  const value = input[field];
  const required = options.required ?? false;
  const min = options.min ?? 1;
  const max = options.max ?? MAX_TEXT;

  if (value === undefined || value === null || String(value).trim() === "") {
    if (required) errors.push(`El campo ${label} es obligatorio.`);
    return;
  }

  const text = String(value).trim();
  if (text.length < min) {
    errors.push(`El campo ${label} debe tener al menos ${min} caracteres.`);
    return;
  }

  if (text.length > max) {
    errors.push(`El campo ${label} no puede superar ${max} caracteres.`);
    return;
  }

  item[field] = text;
}
