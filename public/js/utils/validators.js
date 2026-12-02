export function validateField(field, rawValue, context = {}) {
  const val = String(rawValue ?? "").trim();

  if (field.required && !val) {
    return `Ingresa ${field.label.toLowerCase()}.`;
  }

  if (!val) return "";

  if (field.type === "email") {
    const ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);
    if (!ok) return "El correo debe incluir @ y un dominio válido.";
  }

  if (field.type === "number") {
    const num = Number(val);
    if (Number.isNaN(num)) return "Debe ser un valor numérico.";
    if (field.min !== undefined && num < field.min) {
      return `El valor mínimo permitido es ${field.min}.`;
    }
    if (field.max !== undefined && num > field.max) {
      return `El valor máximo permitido es ${field.max}.`;
    }
  }

  if (field.minLength && val.length < field.minLength) {
    return `Debe tener al menos ${field.minLength} caracteres.`;
  }

  if (field.pattern && !field.pattern.test(val)) {
    return field.patternMessage || "Formato no válido.";
  }

  if (field.unique && Array.isArray(context.records)) {
    const normalized = val.toLowerCase();
    const duplicate = context.records.find((item) => {
      if (context.currentId !== null && context.currentId !== undefined && String(item.id) === String(context.currentId)) {
        return false;
      }
      const existingVal = String(item[field.name] ?? "").trim().toLowerCase();
      return existingVal === normalized;
    });
    if (duplicate) {
      return field.uniqueMessage || `Ya existe un registro con ese valor en ${field.label.toLowerCase()}.`;
    }
  }

  return "";
}

export function validateForm(fields, formData, context = {}) {
  const errors = {};
  for (const field of fields) {
    const message = validateField(field, formData[field.name], context);
    if (message) {
      errors[field.name] = message;
    }
  }
  return errors;
}
