import { NormalizedRecord } from '../types';

// stands in for a real CRM like HubSpot — swap fetchCrmData with an actual API call when ready

export interface CrmContact {
  id: string;
  name: string;
  email: string;
  company: string;
  status: 'active' | 'prospect' | 'churned';
  deal_value: number;
  last_activity: string;
}

const MOCK_CONTACTS: CrmContact[] = [
  { id: 'c1', name: 'Alice Johnson', email: 'alice@acmecorp.com', company: 'Acme Corp', status: 'active', deal_value: 45000, last_activity: '2026-03-18T10:00:00Z' },
  { id: 'c2', name: 'Bob Smith', email: 'bob@techwave.io', company: 'TechWave', status: 'prospect', deal_value: 12000, last_activity: '2026-03-17T14:30:00Z' },
  { id: 'c3', name: 'Carol White', email: 'carol@datastream.co', company: 'DataStream', status: 'active', deal_value: 78000, last_activity: '2026-03-19T09:15:00Z' },
  { id: 'c4', name: 'Dan Brown', email: 'dan@nexuslabs.com', company: 'Nexus Labs', status: 'churned', deal_value: 5000, last_activity: '2026-02-10T08:00:00Z' },
  { id: 'c5', name: 'Eva Martinez', email: 'eva@brightsolutions.ai', company: 'Bright Solutions', status: 'active', deal_value: 125000, last_activity: '2026-03-20T11:00:00Z' },
  { id: 'c6', name: 'Frank Lee', email: 'frank@cloudpeak.io', company: 'CloudPeak', status: 'prospect', deal_value: 30000, last_activity: '2026-03-15T16:45:00Z' },
  { id: 'c7', name: 'Grace Kim', email: 'grace@synapsetech.com', company: 'Synapse Tech', status: 'active', deal_value: 62000, last_activity: '2026-03-19T15:20:00Z' },
  { id: 'c8', name: 'Henry Wilson', email: 'henry@pivotanalytics.com', company: 'Pivot Analytics', status: 'prospect', deal_value: 18000, last_activity: '2026-03-16T13:00:00Z' },
];

export async function fetchCrmData(
  _apiKey: string
): Promise<{ raw: CrmContact; normalized: NormalizedRecord }[]> {
  // Simulate slight network latency
  await new Promise((resolve) => setTimeout(resolve, 200 + Math.random() * 300));

  // Occasionally simulate an error to demonstrate retry logic
  if (Math.random() < 0.05) {
    throw new Error('Mock CRM: transient 503 — service temporarily unavailable');
  }

  return MOCK_CONTACTS.map((contact) => ({
    raw: contact,
    normalized: {
      title: contact.name,
      value: contact.deal_value,
      unit: 'USD',
      category: 'crm',
      timestamp: contact.last_activity,
      metadata: {
        email: contact.email,
        company: contact.company,
        status: contact.status,
        contactId: contact.id,
      },
    },
  }));
}
