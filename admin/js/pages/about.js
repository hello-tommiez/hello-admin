import { html } from '../vendor/standalone.module.js';
import { store, bind } from '../store.js';
import { Card, Input, TextArea, Switch, Upload, Divider, Row, Tags, AccordionList, AddLink, ProjectPicker } from '../ui.js';
import { PreviewCard, HeroPreview, ExperiencesPreview, SkillsPreview, EducationPreview, ContactPreview } from '../preview.js';

export const ABOUT_TABS = [
  { id: 'hero', label: 'Hero' },
  { id: 'experiences', label: 'Experiences' },
  { id: 'skills', label: 'Skills' },
  { id: 'education', label: 'Education & Certificates' },
  { id: 'contact', label: 'Contact' },
];

// Link: https://… cho trang ngoài, hoặc /trang (vd /portfolio, /portfolio/qvid) cho trang trong website.
const LINK_PH = '/portfolio hoặc https://…';
const touch = (o, k) => (v) => ((o[k] = v), store.touch());
const remover = (arr) => (i) => (arr.splice(i, 1), store.touch());

const CtaRows = ({ data }) => html`
  <${Divider} label="Nút hành động" />
  ${[['primary', 'Nút chính'], ['secondary', 'Nút phụ']].map(
    ([k, label]) => html`<${Row}>
      <${Input} label=${label} ...${bind(data[k], 'label')} />
      <${Input} label="Link" placeholder=${LINK_PH} ...${bind(data[k], 'href')} />
    <//>`,
  )}
`;

// Khung chung: form bên trái, preview bên phải.
const Split = ({ title, path, preview, children }) => html`<div class="split">
  <${Card} title=${title}>${children}<//>
  <${PreviewCard} path=${path}>${preview}<//>
</div>`;

const Hero = ({ d }) => html`<${Split} title="Hero Header" path="#hero" preview=${html`<${HeroPreview} hero=${d} />`}>
  <div class="hero-grid">
    <${Upload} kind="portrait" label="Ảnh chân dung" folder="about" name="portrait" maxKB=${500} hint="256 × 320 · ≤ 500KB" ...${bind(d, 'portrait')} />
    <div class="stack-fields">
      <${Switch} label="Hiện trạng thái" checked=${d.showBadge} onChange=${touch(d, 'showBadge')} />
      <${Input} label="Trạng thái" ...${bind(d, 'badge')} />
      <${Input} label="Họ tên" ...${bind(d, 'name')} />
    </div>
  </div>
  <${Input} label="Chức danh" ...${bind(d, 'title')} />
  <${TextArea} label="Giới thiệu" ...${bind(d, 'intro')} />
  <${CtaRows} data=${d} />
<//>`;

const Experiences = ({ d }) => html`<${Split} title="Experiences" path="#experiences" preview=${html`<${ExperiencesPreview} data=${d} />`}>
  <${Input} label="Tiêu đề" ...${bind(d, 'title')} />
  <${Input} label="Mô tả ngắn" ...${bind(d, 'subtitle')} />
  <${Divider} label="Danh sách" />
  <${AccordionList}
    items=${d.items}
    heading=${(it) => ({ title: it.company || it.role, subtitle: it.period })}
    onRemove=${remover(d.items)}
    removeLabel="Xoá kinh nghiệm"
    renderBody=${(it) => html`
      <${Input} label="Vị trí" ...${bind(it, 'role')} />
      <${Input} label="Công ty" ...${bind(it, 'company')} />
      <${Input} label="Thời gian" placeholder="10/2025 – Now" ...${bind(it, 'period')} />
      <${TextArea} label="Mô tả" hint="Mỗi dòng một ý. Dòng bắt đầu bằng • sẽ thành bullet." ...${bind(it, 'description')} />
      <${ProjectPicker} label="Project liên quan" list=${(it.projects ||= [])} />
      <${Tags} label="Kỹ năng" value=${it.skills} onChange=${touch(it, 'skills')} />
    `}
  />
  <${AddLink} block onClick=${() => (d.items.unshift({ role: '', company: '', period: '', description: '', projects: [], skills: [] }), store.touch())}>Thêm kinh nghiệm<//>
<//>`;

const Skills = ({ d }) => html`<${Split} title="Skills" path="#skills" preview=${html`<${SkillsPreview} data=${d} />`}>
  <${Input} label="Tiêu đề section" ...${bind(d, 'title')} />
  <${Divider} label="Nhóm kỹ năng" />
  <${AccordionList}
    items=${d.groups}
    heading=${(g) => ({ title: g.name, subtitle: `${g.tags.length} tags` })}
    onRemove=${remover(d.groups)}
    removeLabel="Xoá nhóm"
    renderBody=${(g) => html`
      <${Input} label="Tên nhóm" ...${bind(g, 'name')} />
      <${Tags} label="Tags" value=${g.tags} onChange=${touch(g, 'tags')} />
    `}
  />
  <${AddLink} block onClick=${() => (d.groups.push({ name: "", tags: [] }), store.touch())}>Thêm kỹ năng<//>
<//>`;

const Education = ({ d }) => html`<${Split} title="Education & Certificates" path="#education" preview=${html`<${EducationPreview} data=${d} />`}>
  <${Input} label="Tiêu đề section" ...${bind(d, 'title')} />
  <${Divider} label="Danh sách" />
  <${AccordionList}
    items=${d.items}
    heading=${(it) => ({ title: it.issuer || it.name, subtitle: it.period })}
    onRemove=${remover(d.items)}
    renderBody=${(it) => html`
      <${Input} label="Tên bằng / chứng chỉ" ...${bind(it, 'name')} />
      <${Input} label="Nơi cấp" ...${bind(it, 'issuer')} />
      <${Input} label="Thời gian" ...${bind(it, 'period')} />
      <${TextArea} label="Chi tiết" ...${bind(it, 'details')} />
      <${Input} label="Link credential" placeholder="https://" ...${bind(it, 'credential')} />
      <${Tags} label="Tags" value=${it.tags || []} onChange=${touch(it, 'tags')} />
    `}
  />
  <${AddLink} block onClick=${() => (d.items.unshift({ name: '', issuer: '', period: '', details: '', credential: '', tags: [] }), store.touch())}>Thêm học vấn<//>
<//>`;

const Contact = ({ d }) => html`<${Split} title="Contact" path="#contact" preview=${html`<${ContactPreview} data=${d} />`}>
  <${Input} label="Tiêu đề" ...${bind(d, 'title')} />
  <${Input} label="Email" type="email" ...${bind(d, 'email')} />
  <${Input} label="Điện thoại" ...${bind(d, 'phone')} />
  <${Input} label="Địa chỉ" ...${bind(d, 'address')} />
  <${CtaRows} data=${d} />
<//>`;

const VIEWS = { hero: [Hero, 'hero'], experiences: [Experiences, 'experiences'], skills: [Skills, 'skills'], education: [Education, 'education'], contact: [Contact, 'contact'] };

export function AboutPage({ tab }) {
  const [View, key] = VIEWS[tab] || VIEWS.hero;
  return html`<${View} d=${store.content.about[key]} />`;
}
