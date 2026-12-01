import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Spacing } from '../../constants/designTokens';
import { planCopy, type BillingPlanId, type CatalogPlan } from '../../utils/billingPlans';

type Props = {
  plans: CatalogPlan[];
  value: BillingPlanId;
  onChange: (plan: BillingPlanId) => void;
};

export function PlanPicker({ plans, value, onChange }: Props) {
  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>Okres płatności</Text>
      {plans.map((plan) => {
        const copy = planCopy(plan, plans);
        const selected = value === plan.id;
        return (
          <TouchableOpacity
            key={plan.id}
            style={[styles.option, selected && styles.optionOn]}
            onPress={() => onChange(plan.id)}
            accessibilityRole="button"
            accessibilityState={{ selected }}
          >
            <View style={[styles.radio, selected && styles.radioOn]} />
            <View style={styles.copy}>
              <Text style={styles.title}>{copy.title}</Text>
              <Text style={styles.line}>{copy.monthlyNet}</Text>
              <Text style={styles.line}>{copy.periodGross}</Text>
              {copy.savings ? <Text style={styles.save}>{copy.savings}</Text> : null}
            </View>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginTop: Spacing.lg, width: '100%', minWidth: 0 },
  label: { fontSize: 15, fontWeight: '800', color: '#0F172A', lineHeight: 22, marginBottom: Spacing.sm },
  option: {
    flexDirection: 'row',
    gap: Spacing.md,
    alignItems: 'flex-start',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    padding: Spacing.md,
    marginTop: Spacing.md,
    backgroundColor: '#fff',
    minHeight: 44,
  },
  optionOn: { borderColor: '#7C3AED', backgroundColor: '#F5F3FF' },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: '#CBD5E1',
    marginTop: 2,
  },
  radioOn: { borderColor: '#7C3AED', backgroundColor: '#7C3AED' },
  copy: { flex: 1, minWidth: 0, gap: Spacing.xs },
  title: { fontSize: 16, fontWeight: '800', color: '#0F172A', lineHeight: 22 },
  line: { fontSize: 14, color: '#334155', lineHeight: 20 },
  save: { fontSize: 14, color: '#6D28D9', fontWeight: '700', lineHeight: 20, marginTop: Spacing.xs },
});
