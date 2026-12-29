import { useMemo, useState } from "react";
import {
  Button,
  Card,
  SearchInput,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableColumn,
  TableHead,
  TableRow,
  Tag,
  Text,
  useSnackbar,
} from "@epicgames/eds-react";
import type { Option } from "@epicgames/eds-react";
import { SEED_ASSETS, type Asset, type AssetStatus, type AssetType } from "../data/assets";
import { filterAssets } from "../lib/filterAssets";

const ALL_TYPES: Option<string>[] = [
  { label: "全部类型", value: "全部" },
  { label: "纹理", value: "纹理" },
  { label: "模型", value: "模型" },
  { label: "音频", value: "音频" },
  { label: "材质", value: "材质" },
];

const ALL_STATUSES: Option<string>[] = [
  { label: "全部状态", value: "全部" },
  { label: "草稿", value: "草稿" },
  { label: "已发布", value: "已发布" },
  { label: "已归档", value: "已归档" },
];

function formatUpdated(iso: string) {
  return new Intl.DateTimeFormat("zh-CN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(iso));
}

const statusTagEmphasis = (status: AssetStatus): "low" | "high" => {
  if (status === "已发布") return "high";
  return "low";
};

export function AssetCatalog() {
  const snackbar = useSnackbar();
  const [assets, setAssets] = useState<Asset[]>(() => [...SEED_ASSETS]);
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<Option<string>>(ALL_TYPES[0]);
  const [statusFilter, setStatusFilter] = useState<Option<string>>(ALL_STATUSES[0]);
  const [selectedId, setSelectedId] = useState<string | null>(SEED_ASSETS[0]?.id ?? null);

  const filtered = useMemo(
    () =>
      filterAssets(assets, {
        query,
        type: (typeFilter?.value ?? "全部") as AssetType | "全部",
        status: (statusFilter?.value ?? "全部") as AssetStatus | "全部",
      }),
    [assets, query, typeFilter, statusFilter],
  );

  const selected = filtered.find((a) => a.id === selectedId) ?? filtered[0] ?? null;

  const toggleFavorite = () => {
    if (!selected) return;
    const nextFav = !selected.favorited;
    setAssets((prev) =>
      prev.map((a) => (a.id === selected.id ? { ...a, favorited: nextFav } : a)),
    );
  snackbar.success({
      title: nextFav ? "已加入收藏" : "已取消收藏",
      message: `「${selected.name}」${nextFav ? "已标记为收藏。" : "已从收藏中移除。"}`,
    });
  };

  const archiveSelected = () => {
    if (!selected || selected.status === "已归档") return;
    setAssets((prev) =>
      prev.map((a) => (a.id === selected.id ? { ...a, status: "已归档" as const } : a)),
    );
    snackbar.neutral({
      title: "已归档",
      message: `「${selected.name}」已移至归档状态。`,
    });
  };

  return (
    <Stack gap={16}>
      <Text as="p" variant="paragraphMD">
        本地假数据工作台：可搜索、筛选、点选查看详情，并执行收藏或归档（Snackbar 反馈）。
      </Text>

      <div className="catalog-filters">
        <SearchInput
          label="搜索素材名称"
          value={query}
          onChange={setQuery}
          clearLabel="清除"
        />
        <Select
          label="类型"
          options={ALL_TYPES}
          value={typeFilter}
          onChange={setTypeFilter}
        />
        <Select
          label="状态"
          options={ALL_STATUSES}
          value={statusFilter}
          onChange={setStatusFilter}
        />
      </div>

      <div className="catalog-layout">
        <CatalogTable
          filtered={filtered}
          selectedId={selected?.id ?? null}
          onSelect={setSelectedId}
        />

        {selected ? (
          <Card
            title={selected.name}
            description={selected.description}
            eyebrow={selected.type}
            variant="outline"
            customContent={
              <Stack gap={12} style={{ marginTop: 12 }}>
                <Stack direction="row" gap={8}>
                  <Tag label={selected.status} emphasis={statusTagEmphasis(selected.status)} />
                  {selected.favorited ? <Tag label="已收藏" emphasis="high" /> : null}
                </Stack>
                <Text variant="paragraphSM" as="p">
                  更新于 {formatUpdated(selected.updatedAt)}
                </Text>
                <Stack direction="row" gap={8}>
                  <Button variant="cta" onClick={toggleFavorite}>
                    {selected.favorited ? "取消收藏" : "加入收藏"}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={archiveSelected}
                    disabled={selected.status === "已归档"}
                  >
                    归档
                  </Button>
                </Stack>
              </Stack>
            }
          />
        ) : (
          <Card title="无匹配结果" description="请调整搜索或筛选条件。" variant="outline" />
        )}
      </div>
    </Stack>
  );
}

function CatalogTable({
  filtered,
  selectedId,
  onSelect,
}: {
  filtered: Asset[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  return (
    <div className="mini-table-wrap">
      <Table scrollable>
        <TableHead>
          <TableRow>
            <TableColumn>名称</TableColumn>
            <TableColumn>类型</TableColumn>
            <TableColumn>状态</TableColumn>
            <TableColumn>更新时间</TableColumn>
          </TableRow>
        </TableHead>
        <TableBody>
          {filtered.map((asset) => (
            <TableRow
              key={asset.id}
              className={asset.id === selectedId ? "table-row-selected" : undefined}
              onClick={() => onSelect(asset.id)}
              style={{ cursor: "pointer" }}
            >
              <TableCell>
                {asset.name}
                {asset.favorited ? " ★" : ""}
              </TableCell>
              <TableCell>{asset.type}</TableCell>
              <TableCell>{asset.status}</TableCell>
              <TableCell>{formatUpdated(asset.updatedAt)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}