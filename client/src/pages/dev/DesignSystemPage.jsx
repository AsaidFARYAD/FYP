// DEVELOPMENT ONLY: visual catalogue of the design system (route /design-system,
// registered only when import.meta.env.DEV). All content here is sample content.
// Labels are English on purpose: this page is a developer tool, not a user screen.
import { useState } from 'react';
import { Plus, Search, Trash2, ArrowRight, Mail, Phone } from 'lucide-react';
import {
  Button, Input, Select, Textarea, Card, CardHeader, Badge, Skeleton, Spinner,
  EmptyState, PreviewBadge, Modal, Table, Tabs, useToast, Avatar, Rating,
} from '../../components/ui/index.js';
import { Logo } from '../../components/layout/Logo.jsx';
import { LanguageSelector } from '../../components/layout/LanguageSelector.jsx';
import { ProviderCard } from '../../components/providers/ProviderCard.jsx';
import { ShopCard } from '../../components/shops/ShopCard.jsx';
import { JobCard } from '../../components/jobs/JobCard.jsx';
import { OfferCard } from '../../components/jobs/OfferCard.jsx';
import { JobStatusBadge, OfferStatusBadge } from '../../components/jobs/JobStatusBadge.jsx';
import { NotificationItem } from '../../components/notifications/NotificationItem.jsx';
import { previewProviders, previewShops } from '../../preview-data/index.js';

function Section({ title, children }) {
  return (
    <section className="space-y-4">
      <h2 className="border-b border-line pb-2 text-xl font-bold text-ink">{title}</h2>
      {children}
    </section>
  );
}

const sampleJob = {
  id: 'j1', title: 'AC not cooling, water leaking', category: 'AC & Refrigeration Repair', status: 'Open',
  address: 'Block C, Vehari', distanceKm: 1.4, preferredAt: '2026-12-09T10:00:00Z', budgetMin: 1500, budgetMax: 3000, offerCount: 3,
};
const sampleOffer = {
  provider: { name: 'Muhammad Asif', verified: true, rating: 4.8, reviewCount: 126, distanceKm: 1.2 },
  price: 2500, estimatedTime: '2 hours', message: 'I can come today after 4 pm with gas cylinder.', status: 'pending',
};

export default function DesignSystemPage() {
  const toast = useToast();
  const [tab, setTab] = useState('a');
  const [open, setOpen] = useState(false);

  return (
    <div className="min-h-screen bg-surface">
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-white/90 px-6 py-3 backdrop-blur">
        <Logo />
        <div className="flex items-center gap-3"><PreviewBadge /><LanguageSelector /></div>
      </header>
      <main className="mx-auto max-w-6xl space-y-12 px-6 py-10">
        <h1 className="text-3xl font-extrabold text-ink">Design system <span className="text-brand-700">catalogue</span></h1>

        <Section title="Colours">
          <div className="flex flex-wrap gap-2">
            {[50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950].map((s) => (
              <div key={s} className="text-center text-xs text-ink-muted">
                <div className="size-14 rounded-xl border border-line" style={{ backgroundColor: `var(--color-brand-${s})` }} />
                <span className="ltr-nums">{s}</span>
              </div>
            ))}
          </div>
        </Section>

        <Section title="Buttons">
          <div className="flex flex-wrap items-center gap-3">
            <Button icon={Plus}>Primary</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="outline" iconEnd={ArrowRight}>Outline</Button>
            <Button variant="ghost">Ghost</Button>
            <Button variant="danger" icon={Trash2}>Danger</Button>
            <Button loading>Loading</Button>
            <Button disabled>Disabled</Button>
            <Button size="sm">Small</Button>
            <Button size="lg">Large</Button>
          </div>
          <div className="hero-gradient flex flex-wrap gap-3 rounded-2xl p-5">
            <Button variant="light">Light</Button>
            <Button variant="glass" icon={Search}>Glass</Button>
          </div>
        </Section>

        <Section title="Inputs">
          <div className="grid gap-4 md:grid-cols-2">
            <Input label="Email" required icon={Mail} placeholder="name@example.com" hint="We never share your email." />
            <Input label="Phone" icon={Phone} placeholder="03XXXXXXXXX" error="Enter a valid phone number (03XXXXXXXXX)." />
            <Select label="Category" placeholder="Choose a category" options={[{ value: 'ac', label: 'AC Repair' }, { value: 'el', label: 'Electrician' }]} />
            <Textarea label="Description" placeholder="Describe the problem" />
          </div>
        </Section>

        <Section title="Badges and status">
          <div className="flex flex-wrap gap-2">
            {['neutral', 'brand', 'success', 'warning', 'danger', 'info'].map((tone) => <Badge key={tone} tone={tone} dot>{tone}</Badge>)}
            {['Open', 'Assigned', 'InProgress', 'Completed', 'Cancelled', 'Expired'].map((s) => <JobStatusBadge key={s} status={s} />)}
            {['pending', 'accepted', 'rejected', 'withdrawn'].map((s) => <OfferStatusBadge key={s} status={s} />)}
          </div>
          <div className="flex items-center gap-4"><Avatar name="Sadia Parveen" /><Avatar name="Bilal Ahmed" size="lg" /><Rating value={4.6} count={88} /></div>
        </Section>

        <Section title="Cards">
          <div className="grid gap-4 md:grid-cols-2">
            <Card><CardHeader title="Card" subtitle="Static card with header" /></Card>
            <Card interactive><CardHeader title="Interactive card" subtitle="Lifts on hover" /></Card>
          </div>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            <ProviderCard provider={{ ...previewProviders[0], category: previewProviders[0].category.name, reason: 'Exact category match, very close to you' }} />
            <ProviderCard provider={{ ...previewProviders[2], category: previewProviders[2].category.name, availability: 'off' }} />
            <ShopCard shop={{ ...previewShops[0], category: 'Electrical store', promotion: '10% off LED bulbs' }} />
            <JobCard job={sampleJob} />
            <OfferCard offer={sampleOffer} canAccept onAccept={() => toast.success('Offer accepted (demo only)')} />
          </div>
        </Section>

        <Section title="Navigation: tabs">
          <Tabs value={tab} onChange={setTab} tabs={[{ value: 'a', label: 'Open jobs' }, { value: 'b', label: 'Assigned' }, { value: 'c', label: 'Completed' }]} />
        </Section>

        <Section title="Table">
          <Table
            caption="Sample table"
            columns={[{ key: 'name', header: 'Name' }, { key: 'role', header: 'Role' }, { key: 'status', header: 'Status', render: (r) => <Badge tone="success">{r.status}</Badge> }]}
            rows={[{ id: 1, name: 'Bilal Ahmed', role: 'provider', status: 'active' }, { id: 2, name: 'Ayesha Khan', role: 'user', status: 'active' }]}
          />
        </Section>

        <Section title="Modal and toasts">
          <div className="flex flex-wrap gap-3">
            <Button onClick={() => setOpen(true)}>Open modal</Button>
            <Button variant="outline" onClick={() => toast.success('Saved successfully')}>Success toast</Button>
            <Button variant="outline" onClick={() => toast.error('Something went wrong')}>Error toast</Button>
            <Button variant="outline" onClick={() => toast.info('Heads up')}>Info toast</Button>
          </div>
          <Modal open={open} onClose={() => setOpen(false)} title="Confirm action" description="This is a sample modal."
            footer={<><Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={() => setOpen(false)}>Confirm</Button></>}>
            <p className="text-ink-muted">Modal body content.</p>
          </Modal>
        </Section>

        <Section title="Loading and empty states">
          <div className="grid gap-4 md:grid-cols-3">
            <div className="space-y-2"><Skeleton className="h-6 w-2/3" /><Skeleton className="h-24" /></div>
            <div className="grid place-items-center"><Spinner label="Loading..." /></div>
            <EmptyState title="No jobs yet" description="Jobs you post will appear here." actionLabel="Post a job" actionTo="/jobs/new" />
          </div>
        </Section>

        <Section title="Notifications">
          <div className="max-w-md space-y-1 rounded-2xl border border-line bg-white p-2">
            <NotificationItem notification={{ type: 'offer', title: 'New offer received', message: 'Muhammad Asif sent an offer of Rs. 2,500.', timeLabel: '5 min ago' }} />
            <NotificationItem notification={{ type: 'verification', title: 'Profile verified', message: 'Your CNIC was approved.', isRead: true, timeLabel: '1 day ago' }} />
          </div>
        </Section>
      </main>
    </div>
  );
}
