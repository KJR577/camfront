import { useState } from 'react';
import { Megaphone } from 'lucide-react';
import { PageHeader, Tabs } from '../../components/ui';
import ContentManager from './ContentManager';

// One module: the Admin creates, edits and removes Events, News and Announcements (students and staff are notified).
export default function AlertManagement() {
  const [tab, setTab] = useState('events');
  return (
    <>
      <PageHeader icon={Megaphone} title="Alert Management" subtitle="Create, edit and remove events, news and announcements" />
      <div className="mb-5"><Tabs value={tab} onChange={setTab} tabs={[{ key: 'events', label: '📅 Events' }, { key: 'news', label: '📰 News' }, { key: 'announcements', label: '📢 Announcements' }]} /></div>
      <ContentManager key={tab} kind={tab} embedded />
    </>
  );
}
