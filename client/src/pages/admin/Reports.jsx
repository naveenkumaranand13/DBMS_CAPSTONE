import React from 'react';
import {
  BedDouble,
  CheckCircle2,
  Clock3,
  Download,
  FileBarChart,
  MessageSquareWarning,
  TrendingUp,
  Users,
} from 'lucide-react';
import { useDemo } from '../../data/DemoContext';
import { CATEGORY_LABELS, COMPLAINT_CATEGORIES } from '../../data/mockData';
import {
  averageResolutionDays,
  categoryBreakdown,
  formatDate,
  monthlyTrend,
  occupancyByBlock,
  occupancyTotals,
  statusBreakdown,
} from '../../data/selectors';
import {
  Badge,
  Button,
  Card,
  DataTable,
  PageHeader,
  ProgressBar,
  SectionHeader,
  StatCard,
} from '../../components/ui';
import { CategoryChart, StatusDonut, TrendChart } from '../../components/charts';

export function Reports() {
  const { state, userById } = useDemo();

  const totals = occupancyTotals(state.rooms);
  const blocks = occupancyByBlock(state.rooms);
  const trend = monthlyTrend(state.complaints, 'createdAt', 6);
  const categories = categoryBreakdown(state.complaints);
  const statuses = statusBreakdown(state.complaints);
  const avgDays = averageResolutionDays(state.complaints);

  const resolved = state.complaints.filter((item) => item.status === 'resolved');
  const resolutionRate = state.complaints.length
    ? Math.round((resolved.length / state.complaints.length) * 100)
    : 0;

  const unresolvedOld = state.complaints.filter(
    (item) =>
      item.status !== 'resolved' &&
      (Date.now() - new Date(item.createdAt).getTime()) / 86400000 > 7
  );

  const categoryRows = COMPLAINT_CATEGORIES.map((category) => {
    const items = state.complaints.filter((item) => item.category === category.id);
    const closed = items.filter((item) => item.status === 'resolved');
    return {
      id: category.id,
      label: category.label,
      total: items.length,
      open: items.length - closed.length,
      resolved: closed.length,
      rate: items.length ? Math.round((closed.length / items.length) * 100) : 0,
    };
  }).sort((a, b) => b.total - a.total);

  const occupancyRows = blocks.map((block) => ({
    id: block.label,
    hostel: block.hostel,
    block: block.block,
    rooms: block.rooms,
    capacity: block.capacity,
    occupied: block.occupied,
    vacant: block.vacant,
    rate: block.rate,
  }));

  const exportOccupancy = () => {
    const rows = occupancyRows.map((row) => ({
      Hostel: row.hostel,
      Block: row.block,
      Rooms: row.rooms,
      Beds: row.capacity,
      Occupied: row.occupied,
      Vacant: row.vacant,
      'Occupancy %': row.rate,
    }));
    downloadCsvRows('hostel-hub-occupancy.csv', rows);
  };

  const exportComplaints = () => {
    const rows = state.complaints.map((item) => {
      const room = state.rooms.find((entry) => entry.id === item.roomId);
      return {
        Ticket: item.ticketId,
        Student: userById(item.studentId)?.name || '',
        Room: room ? `${room.block}-${room.roomNumber}` : '',
        Category: CATEGORY_LABELS[item.category],
        Priority: item.priority,
        Status: item.status,
        Raised: formatDate(item.createdAt),
        Resolved: item.resolvedAt ? formatDate(item.resolvedAt) : '',
        Remark: item.wardenRemark || '',
      };
    });
    downloadCsvRows('hostel-hub-complaints.csv', rows);
  };

  const categoryColumns = [
    {
      key: 'label',
      header: 'Category',
      render: (row) => (
        <div>
          <div className="cell-title" style={{ fontSize: '0.84rem' }}>
            {row.label}
          </div>
          <div className="cell-sub">{row.total} raised</div>
        </div>
      ),
    },
    {
      key: 'open',
      header: 'Open',
      render: (row) => <span className="small">{row.open}</span>,
    },
    {
      key: 'resolved',
      header: 'Resolved',
      render: (row) => <span className="small">{row.resolved}</span>,
    },
    {
      key: 'rate',
      header: 'Resolution',
      width: 190,
      render: (row) => (
        <div style={{ minWidth: 140 }}>
          <ProgressBar value={row.rate} tone={row.rate >= 60 ? 'green' : row.rate >= 30 ? 'gold' : 'terracotta'} />
        </div>
      ),
    },
  ];

  return (
    <div className="page">
      <PageHeader
        eyebrow="Administration"
        title="Reports"
        description="Occupancy and complaint health across every hostel, ready to share."
        actions={
          <>
            <Button variant="secondary" size="sm" icon={Download} onClick={exportOccupancy}>
              Occupancy CSV
            </Button>
            <Button variant="primary" size="sm" icon={Download} onClick={exportComplaints}>
              Complaints CSV
            </Button>
          </>
        }
      />

      <div className="grid grid-4">
        <StatCard
          label="Occupancy"
          value={totals.rate}
          suffix="%"
          icon={BedDouble}
          tone="green"
          hint={`${totals.occupied} of ${totals.capacity} beds`}
        />
        <StatCard
          label="Complaints raised"
          value={state.complaints.length}
          icon={MessageSquareWarning}
          tone="terracotta"
          hint="Across both hostels"
        />
        <StatCard
          label="Resolution rate"
          value={resolutionRate}
          suffix="%"
          icon={CheckCircle2}
          tone="gold"
          hint={`${resolved.length} closed with a remark`}
        />
        <StatCard
          label="Avg. resolution"
          value={avgDays}
          suffix=" days"
          decimals={1}
          icon={Clock3}
          tone="olive"
          hint={`${unresolvedOld.length} open for over a week`}
        />
      </div>

      <div className="grid grid-main" style={{ marginTop: 18 }}>
        <div className="stack">
          <Card>
            <SectionHeader
              icon={TrendingUp}
              title="Complaints over time"
              description="Raised per month, last six months."
              action={<span className="tiny mono muted">live demo data</span>}
            />
            <TrendChart data={trend} height={260} />
          </Card>

          <Card>
            <SectionHeader
              icon={FileBarChart}
              title="Category performance"
              description="Which issues get closed, and which linger."
            />
            <DataTable columns={categoryColumns} rows={categoryRows} />
          </Card>

          <Card>
            <SectionHeader
              icon={BedDouble}
              title="Occupancy by block"
              description="Beds occupied against total capacity."
            />
            <DataTable
              columns={[
                {
                  key: 'label',
                  header: 'Block',
                  render: (row) => (
                    <div>
                      <div className="cell-title" style={{ fontSize: '0.84rem' }}>
                        {row.hostel.replace(' Hostel', '')} · {row.block}
                      </div>
                      <div className="cell-sub">{row.rooms} rooms</div>
                    </div>
                  ),
                },
                {
                  key: 'occupied',
                  header: 'Beds',
                  render: (row) => (
                    <span className="small">
                      {row.occupied} / {row.capacity}
                    </span>
                  ),
                },
                {
                  key: 'vacant',
                  header: 'Vacant',
                  render: (row) => <span className="small">{row.vacant}</span>,
                },
                {
                  key: 'rate',
                  header: 'Occupancy',
                  width: 200,
                  render: (row) => (
                    <div style={{ minWidth: 150 }}>
                      <ProgressBar value={row.rate} tone={row.rate > 80 ? 'terracotta' : 'green'} />
                    </div>
                  ),
                },
              ]}
              rows={occupancyRows}
            />
          </Card>
        </div>

        <div className="stack">
          <Card>
            <SectionHeader icon={MessageSquareWarning} title="Status split" description="All complaints." />
            <StatusDonut data={statuses} total={state.complaints.length} height={210} />
            <div className="chart-legend" style={{ justifyContent: 'center', marginTop: 6 }}>
              <span>
                <i className="legend-swatch" style={{ background: 'var(--gold)' }} /> Pending
              </span>
              <span>
                <i className="legend-swatch" style={{ background: 'var(--terracotta)' }} /> In progress
              </span>
              <span>
                <i className="legend-swatch" style={{ background: 'var(--forest)' }} /> Resolved
              </span>
            </div>
          </Card>

          <Card>
            <SectionHeader icon={TrendingUp} title="Issue mix" description="By category, all time." />
            <CategoryChart data={categories} height={230} />
          </Card>

          <Card>
            <SectionHeader icon={CheckCircle2} title="Resolution health" />
            <div className="stack-sm">
              <div className="row-between small">
                <span className="muted">Closed within a week</span>
                <strong>
                  {
                    resolved.filter(
                      (item) =>
                        (new Date(item.resolvedAt) - new Date(item.createdAt)) / 86400000 <= 7
                    ).length
                  }
                  /{resolved.length}
                </strong>
              </div>
              <div className="row-between small">
                <span className="muted">Oldest open ticket</span>
                <strong>
                  {unresolvedOld.length
                    ? `${Math.max(
                        ...unresolvedOld.map((item) =>
                          Math.round((Date.now() - new Date(item.createdAt).getTime()) / 86400000)
                        )
                      )} days`
                    : 'None'}
                </strong>
              </div>
              <div className="row-between small">
                <span className="muted">Unassigned tickets</span>
                <strong>{state.complaints.filter((item) => !item.assignedTo).length}</strong>
              </div>
              <div className="row-between small">
                <span className="muted">Urgent, still open</span>
                <strong>
                  {
                    state.complaints.filter(
                      (item) => item.priority === 'urgent' && item.status !== 'resolved'
                    ).length
                  }
                </strong>
              </div>
            </div>
            <div className="divider" style={{ margin: '14px 0' }} />
            <div className="notice notice-forest">
              <Users size={14} />
              <span>
                {state.users.filter((user) => user.role === 'warden' && user.isActive).length} warden
                managing {state.users.filter((user) => user.role === 'student').length} students.
              </span>
            </div>
          </Card>

          <Card>
            <SectionHeader icon={FileBarChart} title="Report notes" />
            <div className="stack-sm small muted">
              <p>
                Occupancy is derived from active allotments. Vacating or transferring a room updates
                these numbers immediately.
              </p>
              <p>
                Resolution time is measured from submission to the first “resolved” entry in the
                timeline.
              </p>
              <div className="row" style={{ gap: 6 }}>
                <Badge tone="neutral" dot={false}>
                  Updated live
                </Badge>
                <span className="tiny">in-browser demo data</span>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

/** Local CSV writer so reports work without any backend. */
function downloadCsvRows(filename, rows) {
  if (!rows.length) return;
  const headers = Object.keys(rows[0]);
  const escape = (value) => `"${String(value ?? '').replace(/"/g, '""')}"`;
  const csv = [
    headers.join(','),
    ...rows.map((row) => headers.map((header) => escape(row[header])).join(',')),
  ].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
