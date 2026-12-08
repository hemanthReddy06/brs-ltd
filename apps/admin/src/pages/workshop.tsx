import { WEEKDAYS } from '@brs/shared-types';
import {
  Button,
  Card,
  Checkbox,
  QueryGate,
  TextField,
  useSubscribedQuery,
  useToast,
} from '@brs/ui';
import { useCallback, useEffect, useState } from 'react';
import { useClient } from '../session.tsx';

type DayDraft = {
  isoWeekday: number;
  isClosed: boolean;
  opensAt: string;
  closesAt: string;
};

export function WorkshopPage() {
  const client = useClient();
  const { notify } = useToast();
  const load = useCallback(() => client.workshops.getPrimary(), [client]);
  const profile = useSubscribedQuery(client.subscribe, load);
  const auditQuery = useCallback(() => client.settings.listAudit(), [client]);
  const audit = useSubscribedQuery(client.subscribe, auditQuery);
  const data = profile.data;
  const [name, setName] = useState('');
  const [addressLine1, setAddressLine1] = useState('');
  const [addressLine2, setAddressLine2] = useState('');
  const [city, setCity] = useState('');
  const [postcode, setPostcode] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [capacity, setCapacity] = useState('2');
  const [interval, setIntervalMinutes] = useState('30');
  const [hold, setHold] = useState('120');
  const [days, setDays] = useState<DayDraft[]>(
    WEEKDAYS.map((day) => ({
      isoWeekday: day.iso,
      isClosed: day.iso === 7,
      opensAt: '09:00',
      closesAt: day.iso === 6 ? '14:00' : '18:00',
    })),
  );
  const [closureStart, setClosureStart] = useState('');
  const [closureEnd, setClosureEnd] = useState('');
  const [closureReason, setClosureReason] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!data) return;
    setName(data.name);
    setAddressLine1(data.addressLine1);
    setAddressLine2(data.addressLine2 ?? '');
    setCity(data.city);
    setPostcode(data.postcode);
    setPhone(data.phone ?? '');
    setEmail(data.email ?? '');
    setCapacity(String(data.concurrentVehicleCapacity));
    setIntervalMinutes(String(data.appointmentIntervalMinutes));
    setHold(String(data.reservationHoldMinutes));
    setDays(
      data.hours.map((hour) => ({
        isoWeekday: hour.isoWeekday,
        isClosed: hour.isClosed,
        opensAt: hour.opensAt ?? '09:00',
        closesAt: hour.closesAt ?? '17:00',
      })),
    );
  }, [data]);

  async function save(action: () => Promise<unknown>, title: string) {
    setError(null);
    try {
      await action();
      notify({ title, tone: 'success' });
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : 'That change was not saved.',
      );
    }
  }

  return (
    <QueryGate state={profile}>
      {() => (
        <div className="flex flex-col gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Workshop</h1>
            <p className="text-sm text-ink-soft">
              Hours, capacity and closures change which times customers can
              book.
            </p>
          </div>
          {error ? <p className="text-sm text-danger">{error}</p> : null}
          <Card className="grid gap-3 p-4 sm:grid-cols-2">
            <TextField
              label="Workshop name"
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
            <TextField
              label="Phone"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
            />
            <TextField
              label="Address"
              value={addressLine1}
              onChange={(event) => setAddressLine1(event.target.value)}
            />
            <TextField
              label="Address line 2"
              value={addressLine2}
              onChange={(event) => setAddressLine2(event.target.value)}
            />
            <TextField
              label="City"
              value={city}
              onChange={(event) => setCity(event.target.value)}
            />
            <TextField
              label="Postcode"
              value={postcode}
              onChange={(event) => setPostcode(event.target.value)}
            />
            <TextField
              label="Email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
            <div className="sm:col-span-2">
              <Button
                onClick={() =>
                  void save(
                    () =>
                      client.settings.updateProfile({
                        name,
                        addressLine1,
                        addressLine2,
                        city,
                        postcode,
                        phone,
                        email,
                      }),
                    'Workshop details saved',
                  )
                }
              >
                Save details
              </Button>
            </div>
          </Card>
          <Card className="grid gap-3 p-4 sm:grid-cols-3">
            <TextField
              label="Vehicles at once"
              inputMode="numeric"
              value={capacity}
              onChange={(event) => setCapacity(event.target.value)}
            />
            <TextField
              label="Appointment interval (minutes)"
              inputMode="numeric"
              value={interval}
              onChange={(event) => setIntervalMinutes(event.target.value)}
            />
            <TextField
              label="Unpaid hold (minutes)"
              inputMode="numeric"
              value={hold}
              onChange={(event) => setHold(event.target.value)}
            />
            <div className="sm:col-span-3">
              <Button
                onClick={() =>
                  void save(
                    () =>
                      client.settings.updateCapacity({
                        concurrentVehicleCapacity: Number(capacity),
                        appointmentIntervalMinutes: Number(interval),
                        reservationHoldMinutes: Number(hold),
                      }),
                    'Capacity saved',
                  )
                }
              >
                Save capacity
              </Button>
            </div>
          </Card>
          <Card className="flex flex-col gap-3 p-4">
            <h2 className="font-semibold">Opening hours</h2>
            {days.map((day) => (
              <div
                key={day.isoWeekday}
                className="grid items-center gap-2 sm:grid-cols-[8rem_auto_1fr_1fr]"
              >
                <p className="text-sm font-medium">
                  {WEEKDAYS.find((item) => item.iso === day.isoWeekday)?.label}
                </p>
                <Checkbox
                  label="Closed"
                  checked={day.isClosed}
                  onChange={(event) =>
                    setDays((current) =>
                      current.map((item) =>
                        item.isoWeekday === day.isoWeekday
                          ? { ...item, isClosed: event.target.checked }
                          : item,
                      ),
                    )
                  }
                />
                {day.isClosed ? (
                  <p className="text-sm text-ink-soft sm:col-span-2">
                    No opening hours
                  </p>
                ) : (
                  <>
                    <TextField
                      label="Opens"
                      type="time"
                      value={day.opensAt}
                      onChange={(event) =>
                        setDays((current) =>
                          current.map((item) =>
                            item.isoWeekday === day.isoWeekday
                              ? { ...item, opensAt: event.target.value }
                              : item,
                          ),
                        )
                      }
                    />
                    <TextField
                      label="Closes"
                      type="time"
                      value={day.closesAt}
                      onChange={(event) =>
                        setDays((current) =>
                          current.map((item) =>
                            item.isoWeekday === day.isoWeekday
                              ? { ...item, closesAt: event.target.value }
                              : item,
                          ),
                        )
                      }
                    />
                  </>
                )}
              </div>
            ))}
            <Button
              onClick={() =>
                void save(
                  () =>
                    client.settings.updateHours({
                      days: days.map((day) => ({
                        isoWeekday: day.isoWeekday,
                        isClosed: day.isClosed,
                        opensAt: day.isClosed ? null : day.opensAt.slice(0, 5),
                        closesAt: day.isClosed
                          ? null
                          : day.closesAt.slice(0, 5),
                      })),
                    }),
                  'Hours saved',
                )
              }
            >
              Save hours
            </Button>
          </Card>
          <Card className="flex flex-col gap-3 p-4">
            <h2 className="font-semibold">Closures</h2>
            {data?.closures.map((closure) => (
              <div
                key={closure.id}
                className="flex items-center justify-between gap-3 text-sm"
              >
                <span>
                  {formatClosure(closure.startsOn, closure.endsOn)}
                  {closure.reason ? ` · ${closure.reason}` : ''}
                </span>
                <Button
                  variant="ghost"
                  onClick={() =>
                    void save(
                      () => client.settings.removeClosure(closure.id),
                      'Closure removed',
                    )
                  }
                >
                  Remove
                </Button>
              </div>
            ))}
            <div className="grid gap-3 sm:grid-cols-3">
              <TextField
                label="From"
                type="date"
                value={closureStart}
                onChange={(event) => setClosureStart(event.target.value)}
              />
              <TextField
                label="To"
                type="date"
                value={closureEnd}
                onChange={(event) => setClosureEnd(event.target.value)}
              />
              <TextField
                label="Reason"
                value={closureReason}
                onChange={(event) => setClosureReason(event.target.value)}
              />
            </div>
            <Button
              variant="secondary"
              onClick={() =>
                void save(
                  () =>
                    client.settings.addClosure({
                      startsOn: closureStart,
                      endsOn: closureEnd,
                      ...(closureReason ? { reason: closureReason } : {}),
                    }),
                  'Closure added',
                )
              }
            >
              Add closure
            </Button>
          </Card>
          <Card className="p-4">
            <h2 className="font-semibold">Recent changes</h2>
            <ul className="mt-3 flex flex-col gap-2 text-sm">
              {audit.data?.map((item) => (
                <li key={item.id}>
                  <span className="font-medium">{item.summary}</span>
                  <span className="block text-ink-soft">
                    {new Date(item.occurredAt).toLocaleString('en-GB')}
                  </span>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      )}
    </QueryGate>
  );
}

function formatClosure(startsOn: string, endsOn: string): string {
  const format = (value: string) =>
    new Intl.DateTimeFormat('en-GB', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(new Date(`${value}T12:00:00Z`));
  if (startsOn === endsOn) return format(startsOn);
  return `${format(startsOn)} to ${format(endsOn)}`;
}
