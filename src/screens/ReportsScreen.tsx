import React, { useEffect, useState } from 'react';
import { Alert, Text, View } from 'react-native';

import { DateField } from '../components/DateField';
import { AppButton, Card, Chip, EmptyState, IconBadge, Screen, SectionTitle, StatTile } from '../components/ui';
import { useApp } from '../context/AppProvider';
import { startOfMonth, startOfWeek, todayISO } from '../domain/date';
import { formatDateLong } from '../domain/format';
import { useRefreshOnFocus } from '../hooks/useRefreshOnFocus';
import { buildReportHtml, exportAndShareReport } from '../services/pdf';
import { buildReport, type Report } from '../services/reports';
import { listSites } from '../services/sites';
import { type } from '../theme/theme';
import type { Site } from '../types';

type Preset = 'week' | 'month' | 'custom';

export default function ReportsScreen() {
  const { t, money, colors, months, settings } = useApp();

  const [preset, setPreset] = useState<Preset>('month');
  const [from, setFrom] = useState(startOfMonth(todayISO()));
  const [to, setTo] = useState(todayISO());
  const [siteId, setSiteId] = useState<number | null>(null);
  const [sites, setSites] = useState<Site[]>([]);
  const [report, setReport] = useState<Report | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (preset === 'week') {
      setFrom(startOfWeek(todayISO()));
      setTo(todayISO());
    } else if (preset === 'month') {
      setFrom(startOfMonth(todayISO()));
      setTo(todayISO());
    }
  }, [preset]);

  useRefreshOnFocus(() => {
    setSites(listSites());
    setReport(buildReport({ from, to, siteId }));
  }, [from, to, siteId]);

  const exportPdf = async () => {
    if (!report) return;
    setBusy(true);
    try {
      const html = buildReportHtml({
        report,
        t,
        language: settings.language,
        months,
        currency: settings.currency,
      });
      await exportAndShareReport(html, `${t('reportsPdfTitle')} ${report.from} ${report.to}`);
    } catch (error) {
      // The native error says whether the PDF could not be built or the share sheet failed.
      Alert.alert(t('reportsError'), error instanceof Error ? error.message : undefined);
    } finally {
      setBusy(false);
    }
  };

  const siteMode = siteId !== null;

  return (
    <Screen>
      <Card>
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          <Chip label={t('reportsWeekly')} active={preset === 'week'} onPress={() => setPreset('week')} />
          <Chip label={t('reportsMonthly')} active={preset === 'month'} onPress={() => setPreset('month')} />
          <Chip label={t('reportsCustom')} active={preset === 'custom'} onPress={() => setPreset('custom')} />
        </View>

        {preset === 'custom' ? (
          <>
            <DateField label={t('from')} value={from} onChange={setFrom} />
            <DateField label={t('to')} value={to} onChange={setTo} />
          </>
        ) : (
          <Text style={{ fontSize: type.body, color: colors.muted }}>
            {formatDateLong(from, months)} – {formatDateLong(to, months)}
          </Text>
        )}

        {sites.length > 0 ? (
          <View style={{ gap: 6 }}>
            <Text style={{ fontSize: type.small, fontWeight: '600', color: colors.muted }}>{t('reportsSite')}</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              <Chip label={t('reportsAllSites')} active={siteId === null} onPress={() => setSiteId(null)} />
              {sites.map((site) => (
                <Chip key={site.id} label={site.name} active={siteId === site.id} onPress={() => setSiteId(site.id)} />
              ))}
            </View>
          </View>
        ) : null}
      </Card>

      {!report || report.rows.length === 0 ? (
        <EmptyState icon="reports" title={t('reportsTitle')} body={t('reportsEmpty')} />
      ) : (
        <>
          <Card style={{ gap: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <IconBadge icon="reports" size={32} tone="accent" />
              <View style={{ flex: 1 }}>
                <SectionTitle>{t('reportsRange')}</SectionTitle>
                <Text style={{ fontSize: type.small, color: colors.ink, fontWeight: '700' }}>
                  {formatDateLong(report.from, months)} – {formatDateLong(report.to, months)}
                </Text>
              </View>
            </View>
            {report.siteName ? (
              <Text style={{ fontSize: type.small, color: colors.accentDeep, fontWeight: '700' }}>
                {t('reportsPdfSite', { site: report.siteName })}
              </Text>
            ) : null}
            <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
              <StatTile label={t('reportsTotalEarned')} value={money(report.totals.earned)} tone="accent" />
              {!siteMode ? (
                <>
                  <StatTile label={t('reportsTotalAdvances')} value={money(report.totals.advances)} tone="warn" />
                  <StatTile label={t('reportsTotalPaid')} value={money(report.totals.payments)} tone="success" />
                  <StatTile label={t('reportsTotalPending')} value={money(report.totals.pending)} tone="danger" />
                </>
              ) : null}
            </View>
            <Text style={{ fontSize: type.small, color: colors.muted }}>
              {report.rows.length} {t('reportsPeople')}
            </Text>
          </Card>

          <AppButton label={t('reportsExport')} variant="accent" onPress={exportPdf} loading={busy} />

          {report.rows.map((row) => (
            <Card key={row.workerId} style={{ gap: 6 }}>
              <Text style={{ fontSize: type.h3, fontWeight: '700', color: colors.ink }}>{row.name}</Text>
              <Text style={{ fontSize: type.small, color: colors.muted }}>
                {t('reportsPdfDays')}: {row.presentDays} / {row.halfDays}
              </Text>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={{ fontSize: type.body, color: colors.ink, fontWeight: '700' }}>{money(row.earned)}</Text>
                {!siteMode ? (
                  <Text
                    style={{
                      fontSize: type.body,
                      fontWeight: '800',
                      color: row.pending > 0 ? colors.danger : colors.success,
                    }}
                  >
                    {money(row.pending)}
                  </Text>
                ) : null}
              </View>
            </Card>
          ))}
        </>
      )}
    </Screen>
  );
}
