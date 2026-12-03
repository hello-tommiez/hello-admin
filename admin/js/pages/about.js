import { html } from '../vendor/standalone.module.js';
import { store, bind } from '../store.js';
import { Card, Input, TextArea, Switch, Upload, Divider, Row, Tags, Select, AccordionList, AddLink } from '../ui.js';
import { PreviewCard, HeroPreview, ExperiencesPreview, SkillsPreview, EducationPreview, ContactPreview } from '../preview.js';

export const ABOUT_TABS = [
  { id: 'hero', label: 'Hero' },
  { id: 'experiences', label: 'Experiences' },
  { id: 'skills', label: 'Skills' },
  { id: 'education', label: 'Education & Certificates' },
  { id: 'contact', label: 'Contact' },
];

const CtaRows = ({ data }) => html`
  <${Divider} label="Nút hành động" />
  <${Row}>
    <${Input} label="Nút chính" ...${bind(data.primary, 'label')} />
    <${Input} label="Link" ...${bind(data.primary, 'href')} />
  <//>
  <${Row}>
    <${Input} label="Nút phụ" ...${bind(data.secondary, 'label')} />
    <${Input} label="Link" ...${bind(data.secondary, 'href')} />
  <//>
`;

function Hero({ d }) {
  return html`<div class="split">
    <${Card} title="Hero" description="Phần đầu trang About.">
      <${Switch} label="Hiện badge trạng thái" checked=${d.showBadge} onChange=${(v) => ((d.showBadge = v), store.touch())} />
      <${Input} label="Badge" ...${bind(d, 'badge')} />
      <${Input} label="Họ tên" ...${bind(d, 'name')} />
      <${Input} label="Chức danh" ...${bind(d, 'title')} />
      <${TextArea} label="Giới thiệu" ...${bind(d, 'intro')} />
      <${Upload} label="Ảnh chân dung" folder="about" name="portrait" ...${bind(d, 'portrait')} />
      <${CtaRows} data=${d} />
    <//>
    <${PreviewCard} path="#hero"><${HeroPreview} hero=${d} /><//>
  </div>`;
}

function Experiences({ d }) {
  const projectOptions = store.projects.map((p) => ({ value: p.slug, label: p.name }));
  return html`<div class="split">
    <${Card} title="Experiences" description="Dòng thời gian kinh nghiệm, mới nhất ở trên. Kéo để đổi thứ tự.">
      <${Input} label="Tiêu đề section" ...${bind(d, 'title')} />
      <${Input} label="Mô tả ngắn" ...${bind(d, 'subtitle')} />
      <${Divider} label="Danh sách" />
      <${AccordionList}
        items=${d.items}
        heading=${(it) => ({ title: [it.role, it.company].filter(Boolean).join(' · '), subtitle: it.period })}
        onRemove=${(i) => (d.items.splice(i, 1), store.touch())}
        removeLabel="Xoá kinh nghiệm"
        renderBody=${(it) => html`
          <${Input} label="Vị trí" ...${bind(it, 'role')} />
          <${Input} label="Công ty" ...${bind(it, 'company')} />
          <${Input} label="Thời gian" placeholder="10/2025 – Now" ...${bind(it, 'period')} />
          <${TextArea} label="Mô tả" hint="Mỗi dòng một ý. Dòng bắt đầu bằng • sẽ thành bullet." ...${bind(it, 'description')} />
          <${Select} label="Project liên quan" placeholder="— Không có —" options=${projectOptions} ...${bind(it, 'project')} />
          <${Tags} label="Kỹ năng" value=${it.skills} onChange=${(v) => ((it.skills = v), store.touch())} />
        `}
      />
      <${AddLink}
        onClick=${() => {
          d.items.unshift({ role: '', company: '', period: '', description: '', project: '', skills: [] });
          store.touch();
        }}
        >Thêm kinh nghiệm<//
      >
    <//>
    <${PreviewCard} path="#experiences"><${ExperiencesPreview} data=${d} /><//>
  </div>`;
}

function Skills({ d }) {
  return html`<div class="split">
    <${Card} title="Skills" description="Tối đa 3 nhóm để vừa 3 cột.">
      <${Input} label="Tiêu đề section" ...${bind(d, 'title')} />
      <${Divider} label="Nhóm kỹ năng" />
      <${AccordionList}
        items=${d.groups}
        heading=${(g) => ({ title: g.name, subtitle: `${g.tags.length} tag` })}
        onRemove=${(i) => (d.groups.splice(i, 1), store.touch())}
        removeLabel="Xoá nhóm"
        renderBody=${(g) => html`
          <${Input} label="Tên nhóm" ...${bind(g, 'name')} />
          <${Tags} label="Tags" value=${g.tags} onChange=${(v) => ((g.tags = v), store.touch())} />
        `}
      />
      ${d.groups.length < 3 &&
      html`<${AddLink} onClick=${() => (d.groups.push({ name: '', tags: [] }), store.touch())}>Thêm nhóm<//>`}
    <//>
    <${PreviewCard} path="#skills"><${SkillsPreview} data=${d} /><//>
  </div>`;
}

function Education({ d }) {
  return html`<div class="split">
    <${Card} title="Education & Certificates" description="Bằng cấp và chứng chỉ, mới nhất ở trên.">
      <${Input} label="Tiêu đề section" ...${bind(d, 'title')} />
      <${Divider} label="Danh sách" />
      <${AccordionList}
        items=${d.items}
        heading=${(it) => ({ title: [it.short || it.name, it.issuer].filter(Boolean).join(' · '), subtitle: it.period })}
        onRemove=${(i) => (d.items.splice(i, 1), store.touch())}
        renderBody=${(it) => html`
          <${Input} label="Tên bằng / chứng chỉ" ...${bind(it, 'name')} />
          <${Input} label="Nơi cấp" ...${bind(it, 'issuer')} />
          <${Input} label="Thời gian" ...${bind(it, 'period')} />
          <${TextArea} label="Chi tiết" ...${bind(it, 'details')} />
          <${Input} label="Link credential" placeholder="https://" ...${bind(it, 'credential')} />
          <${Tags} label="Tags" value=${it.tags || []} onChange=${(v) => ((it.tags = v), store.touch())} />
        `}
      />
      <${AddLink}
        onClick=${() => (d.items.unshift({ name: '', short: '', issuer: '', period: '', details: '', credential: '', tags: [] }), store.touch())}
        >Thêm mục<//
      >
    <//>
    <${PreviewCard} path="#education"><${EducationPreview} data=${d} /><//>
  </div>`;
}

function Contact({ d }) {
  return html`<div class="split">
    <${Card} title="Contact" description="Khối liên hệ cuối trang.">
      <${Input} label="Tiêu đề" ...${bind(d, 'title')} />
      <${Input} label="Email" type="email" ...${bind(d, 'email')} />
      <${Input} label="Điện thoại" ...${bind(d, 'phone')} />
      <${Input} label="Địa chỉ" ...${bind(d, 'address')} />
      <${CtaRows} data=${d} />
    <//>
    <${PreviewCard} path="#contact"><${ContactPreview} data=${d} /><//>
  </div>`;
}

export function AboutPage({ tab }) {
  const a = store.content.about;
  switch (tab) {
    case 'experiences':
      return html`<${Experiences} d=${a.experiences} />`;
    case 'skills':
      return html`<${Skills} d=${a.skills} />`;
    case 'education':
      return html`<${Education} d=${a.education} />`;
    case 'contact':
      return html`<${Contact} d=${a.contact} />`;
    default:
      return html`<${Hero} d=${a.hero} />`;
  }
}
