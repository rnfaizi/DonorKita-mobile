import { donorPrimaryAction, greeting, quickActionsFor, stockAlerts } from '../src/lib/home';

describe('home', () => {
  test('menu cepat berbeda per peran dan membawa jumlah', () => {
    const donor = quickActionsFor('donor', { invitations: 2, unread: 1 });
    expect(donor.map((a) => a.key)).toEqual(['invitations', 'events', 'stock', 'profile', 'screening', 'notifications']);
    expect(donor[0].count).toBe(2);
    expect(quickActionsFor('requester').map((a) => a.key)).toContain('new');
    const staff = quickActionsFor('staff', { pending: 4 });
    expect(staff[0].key).toBe('arrival');
    expect(staff.find((a) => a.key === 'verify').count).toBe(4);
    expect(quickActionsFor('admin').map((a) => a.key)).toEqual(staff.map((a) => a.key));
  });

  test('tab dibuka sebagai tab, layar detail sebagai push', () => {
    const donor = quickActionsFor('donor');
    expect(donor.find((a) => a.key === 'events').tab).toBe(true);
    expect(donor.find((a) => a.key === 'profile').tab).toBeUndefined();
  });

  test('stockAlerts menggabungkan fasilitas dan mendahulukan yang kritis', () => {
    const stock = [
      { facility_id: 'f1', items: [
        { blood_type: 'o', rhesus: 'positive', component: 'prc', level: 'low' },
        { blood_type: 'a', rhesus: 'negative', component: 'prc', level: 'critical' },
        { blood_type: 'b', rhesus: 'positive', component: 'plasma', level: 'critical' },
      ] },
      { facility_id: 'f2', items: [
        { blood_type: 'o', rhesus: 'positive', component: 'prc', level: 'critical' },
        { blood_type: 'ab', rhesus: 'positive', component: 'prc', level: 'sufficient' },
      ] },
    ];
    const a = stockAlerts(stock);
    expect(a.map((x) => `${x.key}:${x.level}`)).toEqual(['a_negative:critical', 'o_positive:critical']);
    expect(stockAlerts(null)).toEqual([]);
  });

  test('tindakan utama pendonor mengikuti keadaannya', () => {
    expect(donorPrimaryAction(null).to).toBe('/donor-profile');
    expect(donorPrimaryAction({ eligibility: { reasons: ['screening_required'] } }).to).toBe('/screening');
    expect(donorPrimaryAction({ eligibility: { eligible: true, reasons: [] } })).toMatchObject({ to: '/events', tab: true });
  });

  test('sapaan sesuai jam', () => {
    expect(greeting(new Date(2026, 11, 10, 8))).toBe('Selamat pagi');
    expect(greeting(new Date(2026, 11, 10, 13))).toBe('Selamat siang');
    expect(greeting(new Date(2026, 11, 10, 16))).toBe('Selamat sore');
    expect(greeting(new Date(2026, 11, 10, 20))).toBe('Selamat malam');
  });
});
