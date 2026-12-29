import { useState } from "react";
import {
  AlertBanner,
  Button,
  Card,
  Checkbox,
  Chip,
  ChipGroup,
  IconButton,
  Radio,
  RadioGroup,
  SearchInput,
  SegmentedControl,
  Segment,
  Select,
  Slider,
  Stack,
  Switch,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableColumn,
  TableHead,
  TableRow,
  Tabs,
  Tag,
  Text,
  TextField,
  Tooltip,
} from "@epicgames/eds-react";
import { StarIcon } from "@epicgames/eds-react/icons";
import type { Option } from "@epicgames/eds-react";

const typeOptions: Option<string>[] = [
  { label: "选项甲", value: "a" },
  { label: "选项乙", value: "b" },
  { label: "选项丙", value: "c" },
];

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="gallery-section">
      <Stack gap={16}>
        <Text as="h2" variant="headingMD">
          {title}
        </Text>
        {children}
      </Stack>
    </section>
  );
}

export function ComponentGallery() {
  const [segment, setSegment] = useState("left");
  const [slider, setSlider] = useState(40);
  const [checked, setChecked] = useState(true);
  const [switched, setSwitched] = useState(false);
  const [search, setSearch] = useState("");
  const [selectVal, setSelectVal] = useState<Option<string> | null>(typeOptions[0]);

  return (
    <Stack gap={8}>
      <Section title="按钮 Button">
        <Stack direction="row" gap={12} style={{ flexWrap: "wrap" }}>
          <Button variant="cta">主要操作</Button>
          <Button variant="solid">实心</Button>
          <Button variant="outline">描边</Button>
          <Button variant="ghost">幽灵</Button>
          <Button disabled>禁用</Button>
        </Stack>
      </Section>

      <Section title="图标按钮 IconButton">
        <Stack direction="row" gap={12}>
          <IconButton aria-label="收藏" variant="ghost" size="md" icon={<StarIcon />} />
          <IconButton
            aria-label="收藏（禁用）"
            variant="solid"
            size="sm"
            disabled
            icon={<StarIcon />}
          />
        </Stack>
      </Section>

      <Section title="文本框 TextField">
        <Stack gap={12} style={{ maxWidth: 360 }}>
          <TextField label="标题" placeholder="请输入标题" />
          <TextField label="只读字段" value="不可编辑" readOnly />
          <TextField label="错误状态" error helperText="请检查输入格式" />
        </Stack>
      </Section>

      <Section title="搜索 SearchInput">
        <SearchInput
          label="搜索组件"
          value={search}
          onChange={setSearch}
          clearLabel="清除搜索"
          style={{ maxWidth: 360 }}
        />
      </Section>

      <Section title="下拉选择 Select">
        <Select
          label="演示选项"
          options={typeOptions}
          value={selectVal}
          onChange={setSelectVal}
          style={{ maxWidth: 360 }}
        />
      </Section>

      <Section title="多选控件">
        <Stack gap={16}>
          <Checkbox checked={checked} onChange={setChecked} label="同意预览条款" />
          <Switch checked={switched} onChange={setSwitched} label="启用实时预览" />
          <RadioGroup label="导出格式" name="export-format" defaultValue="png">
            <Radio value="png">PNG</Radio>
            <Radio value="exr">EXR</Radio>
            <Radio value="fbx">FBX</Radio>
          </RadioGroup>
        </Stack>
      </Section>

      <Section title="滑块 Slider">
        <Slider
          label="不透明度"
          value={slider}
          onChange={setSlider}
          min={0}
          max={100}
          style={{ maxWidth: 360 }}
        />
      </Section>

      <Section title="分段控件 SegmentedControl">
        <SegmentedControl value={segment} onChange={setSegment} aria-label="对齐方式">
          <Segment value="left" label="左" />
          <Segment value="center" label="中" />
          <Segment value="right" label="右" />
        </SegmentedControl>
      </Section>

      <Section title="标签页 Tabs">
        <Tabs defaultValue={0}>
          <Tab label="概览" content={<Text variant="paragraphMD">这是标签页内的示例内容。</Text>} />
          <Tab label="属性" content={<Text variant="paragraphMD">展示第二页内容。</Text>} />
          <Tab label="历史" disabled />
        </Tabs>
      </Section>

      <Section title="表格 Table">
        <div className="mini-table-wrap">
          <Table scrollable>
            <TableHead>
              <TableRow>
                <TableColumn>名称</TableColumn>
                <TableColumn>类型</TableColumn>
                <TableColumn>状态</TableColumn>
              </TableRow>
            </TableHead>
            <TableBody>
              <TableRow>
                <TableCell>示例 A</TableCell>
                <TableCell>纹理</TableCell>
                <TableCell>已发布</TableCell>
              </TableRow>
              <TableRow>
                <TableCell>示例 B</TableCell>
                <TableCell>模型</TableCell>
                <TableCell>草稿</TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </div>
      </Section>

      <Section title="Tag 与 Chip">
        <Stack direction="row" gap={8} style={{ flexWrap: "wrap" }}>
          <Tag label="已发布" />
          <Tag label="高优先级" emphasis="high" />
        </Stack>
        <ChipGroup aria-label="标签组">
          <Chip value="vfx" label="特效" removeLabel="移除特效" onRemove={() => undefined} />
          <Chip value="ui" label="界面" removeLabel="移除界面" onRemove={() => undefined} />
        </ChipGroup>
      </Section>

      <Section title="Tooltip">
        <Tooltip label="悬停查看提示">
          <Button variant="outline">指向我</Button>
        </Tooltip>
      </Section>

      <Section title="AlertBanner">
        <AlertBanner
          status="informational"
          message="这是一条信息横幅，用于展台演示 AlertBanner 组件。"
        />
      </Section>

      <Section title="Card">
        <Card
          title="组件卡片"
          description="EDS Card 用于承载标题与描述，适合列表或详情摘要。"
          variant="outline"
          style={{ maxWidth: 400 }}
        />
      </Section>
    </Stack>
  );
}