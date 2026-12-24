/**
 * Minimal JSON-Schema-style validation for provider responses. Supported
 * keywords: `type` (a name or an array of names), `required`, `properties`,
 * `items`, `enum`, `minimum` and `maximum`. Unknown keywords are ignored.
 *
 * Returns a list of human-readable problems, empty when `value` matches.
 */
export function validateJsonSchema(value, schema, path = "$") {
  const problems = [];
  if (!schema || typeof schema !== "object") {
    return problems;
  }

  if (schema.type !== undefined) {
    const types = Array.isArray(schema.type) ? schema.type : [schema.type];
    if (!types.some((type) => matchesType(value, type))) {
      return [`${path}: expected ${types.join(" or ")}`];
    }
  }

  if (schema.enum !== undefined && !schema.enum.includes(value)) {
    problems.push(`${path}: not one of the allowed values`);
  }
  if (typeof value === "number") {
    if (schema.minimum !== undefined && value < schema.minimum) {
      problems.push(`${path}: below minimum ${schema.minimum}`);
    }
    if (schema.maximum !== undefined && value > schema.maximum) {
      problems.push(`${path}: above maximum ${schema.maximum}`);
    }
  }

  if (value !== null && typeof value === "object" && !Array.isArray(value)) {
    for (const key of schema.required ?? []) {
      if (!(key in value)) {
        problems.push(`${path}.${key}: required`);
      }
    }
    for (const [key, child] of Object.entries(schema.properties ?? {})) {
      if (key in value) {
        problems.push(...validateJsonSchema(value[key], child, `${path}.${key}`));
      }
    }
  }

  if (Array.isArray(value) && schema.items) {
    value.forEach((item, i) => {
      problems.push(...validateJsonSchema(item, schema.items, `${path}[${i}]`));
    });
  }
  return problems;
}

function matchesType(value, type) {
  switch (type) {
    case "null":
      return value === null;
    case "array":
      return Array.isArray(value);
    case "object":
      return value !== null && typeof value === "object" && !Array.isArray(value);
    case "integer":
      return Number.isInteger(value);
    case "number":
      return typeof value === "number" && Number.isFinite(value);
    default:
      return typeof value === type;
  }
}
