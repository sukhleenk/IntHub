import { NormalizedRecord, IntegrationType } from '../types';

// maps raw API responses to a consistent shape regardless of source

export interface FieldMapping {
  sourceField: string;   // dot-notation path into the raw object
  targetField: string;
  transform?: 'toString' | 'toNumber' | 'toDate' | 'celsius_to_fahrenheit';
}

export interface TransformSchema {
  type: IntegrationType;
  titleField: string;
  valueField: string;
  timestampField: string;
  unitOverride?: string;
  mappings: FieldMapping[];
}

const DEFAULT_SCHEMAS: Record<IntegrationType, TransformSchema> = {
  weather: {
    type: 'weather',
    titleField: 'name',
    valueField: 'main.temp',
    timestampField: 'dt',
    unitOverride: '°C',
    mappings: [
      { sourceField: 'main.humidity', targetField: 'humidity', transform: 'toNumber' },
      { sourceField: 'main.pressure', targetField: 'pressure', transform: 'toNumber' },
      { sourceField: 'wind.speed', targetField: 'windSpeed', transform: 'toNumber' },
    ],
  },
  finance: {
    type: 'finance',
    titleField: 'Global Quote.01. symbol',
    valueField: 'Global Quote.05. price',
    timestampField: 'Global Quote.07. latest trading day',
    unitOverride: 'USD',
    mappings: [
      { sourceField: 'Global Quote.09. change', targetField: 'change', transform: 'toNumber' },
      { sourceField: 'Global Quote.06. volume', targetField: 'volume', transform: 'toNumber' },
    ],
  },
  crm: {
    type: 'crm',
    titleField: 'name',
    valueField: 'deal_value',
    timestampField: 'last_activity',
    unitOverride: 'USD',
    mappings: [
      { sourceField: 'status', targetField: 'status' },
      { sourceField: 'company', targetField: 'company' },
    ],
  },
};

function getNestedValue(obj: Record<string, unknown>, path: string): unknown {
  return path.split('.').reduce<unknown>((acc, key) => {
    if (acc && typeof acc === 'object') {
      return (acc as Record<string, unknown>)[key];
    }
    return undefined;
  }, obj);
}

function applyTransform(value: unknown, transform?: FieldMapping['transform']): unknown {
  if (!transform) return value;
  switch (transform) {
    case 'toNumber': return typeof value === 'string' ? parseFloat(value) : Number(value);
    case 'toString': return String(value);
    case 'toDate': {
      const n = Number(value);
      return isNaN(n) ? new Date(String(value)).toISOString() : new Date(n * 1000).toISOString();
    }
    case 'celsius_to_fahrenheit': return (Number(value) * 9) / 5 + 32;
    default: return value;
  }
}

export function transform(
  raw: Record<string, unknown>,
  type: IntegrationType,
  customSchema?: Partial<TransformSchema>
): NormalizedRecord {
  const schema = { ...DEFAULT_SCHEMAS[type], ...customSchema };

  const rawTitle = getNestedValue(raw, schema.titleField);
  const rawValue = getNestedValue(raw, schema.valueField);
  const rawTs = getNestedValue(raw, schema.timestampField);

  const title = String(rawTitle ?? 'Unknown');
  const value = typeof rawValue === 'string' ? parseFloat(rawValue) || rawValue : (rawValue as number);
  const timestamp = (() => {
    const n = Number(rawTs);
    if (!isNaN(n) && n > 1000000000) return new Date(n * 1000).toISOString();
    return rawTs ? new Date(String(rawTs)).toISOString() : new Date().toISOString();
  })();

  const metadata: Record<string, unknown> = {};
  for (const mapping of schema.mappings) {
    const v = getNestedValue(raw, mapping.sourceField);
    metadata[mapping.targetField] = applyTransform(v, mapping.transform);
  }

  return {
    title,
    value,
    unit: schema.unitOverride,
    category: type,
    timestamp,
    metadata,
  };
}

export function applyCustomMappings(
  normalized: NormalizedRecord,
  userMappings: FieldMapping[]
): NormalizedRecord {
  const updated = { ...normalized };
  for (const mapping of userMappings) {
    const srcValue = (normalized.metadata as Record<string, unknown>)[mapping.sourceField];
    if (srcValue !== undefined) {
      const transformed = applyTransform(srcValue, mapping.transform);
      if (mapping.targetField === 'value') {
        updated.value = transformed as string | number;
      } else if (mapping.targetField === 'title') {
        updated.title = String(transformed);
      } else {
        updated.metadata = { ...updated.metadata, [mapping.targetField]: transformed };
      }
    }
  }
  return updated;
}
