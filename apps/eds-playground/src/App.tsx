import { useMemo, useState } from "react";
import {
  EDSProvider,
  highDensityThemeClass,
  lowDensityThemeClass,
  Segment,
  SegmentedControl,
  SnackbarProvider,
  Stack,
  Tab,
  Tabs,
  Text,
} from "@epicgames/eds-react";
import { ComponentGallery } from "./components/ComponentGallery";
import { AssetCatalog } from "./components/AssetCatalog";

type Density = "low" | "high";

export default function App() {
  const [density, setDensity] = useState<Density>("low");

  const themeClass = useMemo(
    () => (density === "low" ? lowDensityThemeClass : highDensityThemeClass),
    [density],
  );

  return (
    <div className={`app-shell ${themeClass}`}>
      <EDSProvider themeClass={themeClass} locale="zh-CN">
        <SnackbarProvider position="bottomRight" duration={4000}>
          <Stack gap={24} style={{ maxWidth: 1200 }}>
            <header className="app-header">
              <Stack gap={8}>
                <Text as="h1" variant="heading2XL">
                  组件工坊
                </Text>
                <p className="disclaimer">
                  基于 Epic Design System 的非官方本地体验台，用于浏览 @epicgames/eds-react
                  组件与小型素材目录演示。非 Epic Games / Unreal Engine 官方产品。
                </p>
              </Stack>
              <Stack gap={4}>
                <Text variant="uiSM" as="span">
                  界面密度
                </Text>
                <SegmentedControl
                  value={density}
                  onChange={(v) => setDensity(v as Density)}
                  aria-label="界面密度"
                >
                  <Segment value="low" label="疏松" />
                  <Segment value="high" label="紧密" />
                </SegmentedControl>
              </Stack>
            </header>

            <Tabs defaultValue={0} divider>
              <Tab label="组件展台" content={<ComponentGallery />} />
              <Tab label="素材目录" content={<AssetCatalog />} />
            </Tabs>
          </Stack>
        </SnackbarProvider>
      </EDSProvider>
    </div>
  );
}