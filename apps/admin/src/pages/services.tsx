import type { CatalogueService } from '@brs/api-client';
import {
  formatDuration,
  formatPence,
  formatPoundsInput,
  parsePoundsToPence,
} from '@brs/shared-types';
import {
  Button,
  Card,
  Checkbox,
  Dialog,
  QueryGate,
  SelectField,
  TextField,
  useSubscribedQuery,
  useToast,
} from '@brs/ui';
import { useCallback, useState } from 'react';
import { useClient } from '../session.tsx';

export function ServicesPage() {
  const client = useClient();
  const { notify } = useToast();
  const load = useCallback(() => client.catalogue.listAdmin(), [client]);
  const catalogue = useSubscribedQuery(client.subscribe, load);
  const [editing, setEditing] = useState<CatalogueService | null>(null);
  const [creating, setCreating] = useState(false);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Services</h1>
          <p className="text-sm text-ink-soft">
            Price changes apply to new bookings only.
          </p>
        </div>
        <Button onClick={() => setCreating(true)}>Add service</Button>
      </div>
      <QueryGate state={catalogue}>
        {(categories) => (
          <div className="flex flex-col gap-5">
            {categories.map((category) => (
              <section key={category.id}>
                <div className="mb-2 flex items-center justify-between gap-3">
                  <h2 className="font-semibold">{category.name}</h2>
                  <Button
                    variant="ghost"
                    onClick={() =>
                      void client.catalogue
                        .setCategoryActive(category.id, !category.isActive)
                        .then(() =>
                          notify({
                            title: category.isActive
                              ? 'Category hidden'
                              : 'Category shown',
                            tone: 'success',
                          }),
                        )
                    }
                  >
                    {category.isActive ? 'Hide' : 'Show'}
                  </Button>
                </div>
                <div className="flex flex-col gap-2">
                  {category.services.map((service) => (
                    <Card
                      key={service.workshopServiceId}
                      className="flex items-center justify-between gap-3 p-4"
                    >
                      <div className="min-w-0">
                        <p className="font-medium">{service.name}</p>
                        <p className="text-sm text-ink-soft">
                          {formatDuration(service.durationMinutes)} ·{' '}
                          {service.isEnabled ? 'Offered' : 'Hidden'}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <p className="font-semibold">
                          {formatPence(service.grossPricePence)}
                        </p>
                        <Button
                          variant="secondary"
                          onClick={() => setEditing(service)}
                        >
                          Edit
                        </Button>
                      </div>
                    </Card>
                  ))}
                </div>
              </section>
            ))}
            {editing ? (
              <ServiceEditor
                service={editing}
                onClose={() => setEditing(null)}
                onSave={async (input) => {
                  await client.catalogue.updateService(input);
                  notify({ title: 'Service updated', tone: 'success' });
                  setEditing(null);
                }}
              />
            ) : null}
            {creating ? (
              <CreateService
                categories={categories.map((category) => ({
                  id: category.id,
                  name: category.name,
                }))}
                onClose={() => setCreating(false)}
                onSave={async (input) => {
                  await client.catalogue.createService(input);
                  notify({ title: 'Service added', tone: 'success' });
                  setCreating(false);
                }}
              />
            ) : null}
          </div>
        )}
      </QueryGate>
    </div>
  );
}

function ServiceEditor({
  service,
  onClose,
  onSave,
}: {
  service: CatalogueService;
  onClose: () => void;
  onSave: (input: {
    workshopServiceId: string;
    name: string;
    description: string | null;
    durationMinutes: number;
    grossPricePence: number;
    vatRateBps: number;
    isEnabled: boolean;
  }) => Promise<void>;
}) {
  const [name, setName] = useState(service.name);
  const [description, setDescription] = useState(service.description ?? '');
  const [price, setPrice] = useState(
    formatPoundsInput(service.grossPricePence),
  );
  const [duration, setDuration] = useState(String(service.durationMinutes));
  const [enabled, setEnabled] = useState(service.isEnabled);
  const [error, setError] = useState<string | null>(null);

  return (
    <Dialog open title={`Edit ${service.name}`} onClose={onClose}>
      <form
        className="flex flex-col gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          const grossPricePence = parsePoundsToPence(price);
          const durationMinutes = Number(duration);
          if (grossPricePence === null || !Number.isInteger(durationMinutes)) {
            setError('Enter a price in pounds and a whole number of minutes.');
            return;
          }
          void onSave({
            workshopServiceId: service.workshopServiceId,
            name,
            description,
            durationMinutes,
            grossPricePence,
            vatRateBps: service.vatRateBps,
            isEnabled: enabled,
          }).catch((caught: unknown) =>
            setError(
              caught instanceof Error ? caught.message : 'Could not save.',
            ),
          );
        }}
      >
        <TextField
          label="Name"
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        <TextField
          label="Description"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
        />
        <TextField
          label="Price, including VAT (£)"
          inputMode="decimal"
          value={price}
          onChange={(event) => setPrice(event.target.value)}
        />
        <TextField
          label="Duration in minutes"
          inputMode="numeric"
          value={duration}
          onChange={(event) => setDuration(event.target.value)}
        />
        <Checkbox
          label="Offered to customers"
          checked={enabled}
          onChange={(event) => setEnabled(event.target.checked)}
        />
        {error ? <p className="text-sm text-danger">{error}</p> : null}
        <Button type="submit">Save service</Button>
      </form>
    </Dialog>
  );
}

function CreateService({
  categories,
  onClose,
  onSave,
}: {
  categories: Array<{ id: string; name: string }>;
  onClose: () => void;
  onSave: (input: {
    categoryId: string;
    name: string;
    description: string | null;
    durationMinutes: number;
    grossPricePence: number;
    vatRateBps: number;
  }) => Promise<void>;
}) {
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? '');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [duration, setDuration] = useState('60');
  const [error, setError] = useState<string | null>(null);
  return (
    <Dialog open title="Add a service" onClose={onClose}>
      <form
        className="flex flex-col gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          const grossPricePence = parsePoundsToPence(price);
          if (grossPricePence === null) {
            setError('Enter a price such as 89.00.');
            return;
          }
          void onSave({
            categoryId,
            name,
            description,
            durationMinutes: Number(duration),
            grossPricePence,
            vatRateBps: 2000,
          }).catch((caught: unknown) =>
            setError(
              caught instanceof Error
                ? caught.message
                : 'Could not add the service.',
            ),
          );
        }}
      >
        <SelectField
          label="Category"
          value={categoryId}
          onChange={(event) => setCategoryId(event.target.value)}
        >
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </SelectField>
        <TextField
          label="Name"
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        <TextField
          label="Description"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
        />
        <TextField
          label="Price, including VAT (£)"
          value={price}
          onChange={(event) => setPrice(event.target.value)}
        />
        <TextField
          label="Duration in minutes"
          value={duration}
          onChange={(event) => setDuration(event.target.value)}
        />
        {error ? <p className="text-sm text-danger">{error}</p> : null}
        <Button type="submit">Add service</Button>
      </form>
    </Dialog>
  );
}
