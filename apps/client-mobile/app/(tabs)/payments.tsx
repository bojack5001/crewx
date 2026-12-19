import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import { formatInr } from '@crewx/business-logic';
import { CREWX_COLORS } from '@crewx/shared-ui';
import { supabase } from '@/lib/supabase';
import { useClientAuth } from '@/providers/auth-provider';
import { Card, EmptyView, LoadingView, StatusPill } from '@/components/crewx-ui';

export default function ClientPaymentsScreen() {
  const { clientProfile } = useClientAuth();

  const { data, isLoading } = useQuery({
    queryKey: ['client-payments-invoices', clientProfile?.id],
    enabled: Boolean(clientProfile?.id),
    queryFn: async () => {
      const [payRes, invRes, refRes] = await Promise.all([
        supabase.from('payments').select('*').eq('client_id', clientProfile!.id).order('created_at', { ascending: false }),
        supabase.from('invoices').select('*').eq('client_id', clientProfile!.id).order('issued_at', { ascending: false }),
        supabase.from('refunds').select('*').eq('client_id', clientProfile!.id),
      ]);
      return {
        payments: payRes.data ?? [],
        invoices: invRes.data ?? [],
        refunds: refRes.data ?? [],
      };
    },
  });

  if (isLoading || !data) return <LoadingView message="Loading payments & invoices..." />;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: CREWX_COLORS.background }}>
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <Text style={styles.title}>Payments & Invoices</Text>
        <Text style={styles.sub}>Transparent quotation pricing, balances, and GST-compliant invoices.</Text>

        {data.payments.length === 0 ? (
          <EmptyView title="No payment records" subtitle="Confirmed event quotations will appear here." />
        ) : (
          data.payments.map((p) => (
            <Card key={p.id}>
              <View style={styles.rowBetween}>
                <Text style={styles.cardTitle}>{p.payment_type.toUpperCase()} PAYMENT</Text>
                <StatusPill status={p.status} />
              </View>
              <Text style={styles.line}>Total Due: {formatInr(p.amount_due)}</Text>
              <Text style={styles.line}>Paid: {formatInr(p.amount_paid)}</Text>
              <Text style={styles.balance}>Remaining Balance: {formatInr(Math.max(0, Number(p.amount_due) - Number(p.amount_paid)))}</Text>
            </Card>
          ))
        )}

        <Text style={styles.sectionTitle}>Invoices ({data.invoices.length})</Text>
        {data.invoices.map((inv) => (
          <Card key={inv.id}>
            <View style={styles.rowBetween}>
              <Text style={styles.cardTitle}>{inv.invoice_number}</Text>
              <StatusPill status={inv.status} />
            </View>
            <Text style={styles.line}>Subtotal: {formatInr(inv.subtotal_amount)} · Tax: {formatInr(inv.tax_amount)}</Text>
            <Text style={styles.balance}>Invoice Total: {formatInr(inv.total_amount)}</Text>
          </Card>
        ))}

        {data.refunds.length > 0 && (
          <>
            <Text style={styles.sectionTitle}>Refunds</Text>
            {data.refunds.map((r) => (
              <Card key={r.id}>
                <View style={styles.rowBetween}>
                  <Text style={styles.cardTitle}>{formatInr(r.amount)}</Text>
                  <StatusPill status={r.status} />
                </View>
                <Text style={styles.line}>{r.reason}</Text>
              </Card>
            ))}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 20, fontWeight: '900', color: CREWX_COLORS.primary },
  sub: { fontSize: 12, color: CREWX_COLORS.textMuted, marginBottom: 14 },
  sectionTitle: { fontSize: 15, fontWeight: '800', color: CREWX_COLORS.primary, marginVertical: 10 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  cardTitle: { fontSize: 13, fontWeight: '800', color: CREWX_COLORS.primary },
  line: { fontSize: 12, color: CREWX_COLORS.text, marginTop: 2 },
  balance: { fontSize: 13, fontWeight: '800', color: CREWX_COLORS.secondary, marginTop: 4 },
});
