import { StatusBadge } from '@/components/verso/ui';
import type { StatusTone } from '@/components/verso/ui';
import type { CapabilityRisk } from '@/types';

const RISKS: Record<CapabilityRisk, { tone: StatusTone; label: string }> = {
    low: { tone: 'neutral', label: 'Low risk' },
    medium: { tone: 'info', label: 'Medium risk' },
    high: { tone: 'warning', label: 'High risk' },
    critical: { tone: 'danger', label: 'Critical' },
};

// Soft badge for the risk of a capability. Low risk shows nothing to keep rows calm.
export function RiskBadge({
    risk,
    showLow = false,
}: {
    risk: CapabilityRisk;
    showLow?: boolean;
}) {
    if (risk === 'low' && !showLow) {
        return null;
    }

    const { tone, label } = RISKS[risk] ?? RISKS.low;

    return <StatusBadge tone={tone}>{label}</StatusBadge>;
}
