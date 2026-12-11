import { useCallback, useMemo, useState } from "react";
import { usePathname } from "expo-router";
import { FooterIconButton } from "@/components/sidebar/footer-icon-button";
import { DensityIcon } from "@/components/ui/density-icon";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { useToast } from "@/contexts/toast-context";
import { pluginIconComponent } from "../icons";
import { createPluginNavigation } from "../navigation";
import { hostIdFromPathname } from "../routes";
import { selectPluginSidebarTarget, type PluginSidebarGroup } from "../sidebar-groups";
import { SurfaceErrorBoundary } from "../surface-error-boundary";
import { pressPluginSidebarFooterIcon } from "./footer-icon-action";

function renderNothing() {
  return null;
}

export function PluginSidebarFooterIcon({
  group,
  presentation = "icon",
  onBeforeNavigate,
}: {
  group: Extract<PluginSidebarGroup, { kind: "icon" }>;
  presentation?: "icon" | "menu";
  onBeforeNavigate?: () => void;
}) {
  const pathname = usePathname();
  const target = selectPluginSidebarTarget(group, hostIdFromPathname(pathname));
  const { plugin, item } = target;
  const Icon = useMemo(() => pluginIconComponent(item.icon), [item.icon]);
  const menuIcon = useMemo(
    () => <DensityIcon icon={Icon} size="sm" color="foregroundMuted" />,
    [Icon],
  );
  const toast = useToast();
  const [pendingSignal, setPendingSignal] = useState<AbortSignal | null>(null);
  const signal = plugin.lifetime.signal;
  const pending = pendingSignal === signal;
  const onPress = useCallback(async () => {
    if (pending) return;
    setPendingSignal(signal);
    try {
      await pressPluginSidebarFooterIcon({
        target,
        navigation: createPluginNavigation({ serverId: plugin.serverId, workspaceId: null }),
        onBeforeNavigate,
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : String(error));
    } finally {
      setPendingSignal((current) => (current === signal ? null : current));
    }
  }, [pending, target, plugin, signal, onBeforeNavigate, toast]);
  const title = plugin.i18n.resolve(item.title, plugin.locale);
  const testID = `plugin-sidebar-footer-icon-${plugin.id}-${item.id}`;
  return (
    <SurfaceErrorBoundary installation={plugin} Surface={Icon} renderError={renderNothing}>
      {presentation === "menu" ? (
        <DropdownMenuItem
          closeOnSelect={false}
          disabled={pending}
          onSelect={onPress}
          testID={testID}
          leading={menuIcon}
        >
          {title}
        </DropdownMenuItem>
      ) : (
        <FooterIconButton
          onPress={onPress}
          disabled={pending}
          testID={testID}
          label={title}
          icon={Icon}
        />
      )}
    </SurfaceErrorBoundary>
  );
}
