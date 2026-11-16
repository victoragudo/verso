// Shared Verso types used by the admin UI and every module.

export type VersoNavItem = {
    key: string;
    label: string;
    href: string;
    icon: string;
};

export type DashboardStat = {
    key: string;
    label: string;
    value: number;
    href: string | null;
};
