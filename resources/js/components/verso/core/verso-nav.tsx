import { Link, usePage } from '@inertiajs/react';
import {
    SidebarGroup,
    SidebarGroupLabel,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';
import { VersoIcon } from '@/components/verso/icons';
import { useCurrentUrl } from '@/hooks/use-current-url';

// Sidebar links that modules register on the server (the versoNav prop).
export function VersoNav() {
    const { versoNav } = usePage().props;
    const { isCurrentUrl, isCurrentOrParentUrl } = useCurrentUrl();

    // The dashboard is the parent of every admin URL, so match it exactly.
    const isActive = (href: string, index: number) =>
        index === 0 ? isCurrentUrl(href) : isCurrentOrParentUrl(href);

    return (
        <SidebarGroup className="px-2 py-0">
            <SidebarGroupLabel>Content</SidebarGroupLabel>
            <SidebarMenu>
                {versoNav.map((item, index) => (
                    <SidebarMenuItem key={item.key}>
                        <SidebarMenuButton
                            asChild
                            isActive={isActive(item.href, index)}
                            tooltip={{ children: item.label }}
                        >
                            <Link href={item.href} prefetch>
                                <VersoIcon name={item.icon} />
                                <span>{item.label}</span>
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                ))}
            </SidebarMenu>
        </SidebarGroup>
    );
}
