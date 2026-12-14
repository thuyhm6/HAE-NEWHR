import { Component, OnInit, inject } from '@angular/core';
import { Route, Router } from '@angular/router';
import { NzIconModule } from 'ng-zorro-antd/icon';

import { I18nService } from '../../../../i18n/i18n.service';
import { TabService } from '../../../../shell/tab.service';

interface RecruitStep {
  id: string;
  labelKey: string;
  labelFallback: string;
  /** URL menu cũ cần mở (null: bản cũ không gắn link - "Tạo ra nhân viên mới"). */
  url: string | null;
  titleKey: string;
  titleFallback: string;
}

/**
 * Quy trình tuyển dụng (/hrm/recruitManage/viewRecruitIndex) - port từ
 * WEB-INF/view/hrm/recruitManage/viewRecruitIndex.jsp dự án cũ.
 * Bản cũ là ảnh nền recruit_index.jpg (5 ô xanh nối bằng mũi tên) + 5 link đặt chồng lên ảnh;
 * bản Angular dựng lại sơ đồ bằng CSS (không phụ thuộc ảnh, hiển thị đúng mọi ngôn ngữ).
 * Không cần file service riêng vì trang không gọi API.
 * Bấm vào bước sẽ mở tab: route Angular nếu trang đích đã migrate, ngược lại tab 'external'
 * (giống cách AppShellComponent mở menu chưa migrate).
 */
@Component({
  selector: 'app-recruit-index',
  standalone: true,
  imports: [NzIconModule],
  templateUrl: './recruit-index.component.html',
  styleUrl: './recruit-index.component.scss',
})
export class RecruitIndexComponent implements OnInit {
  protected readonly i18n = inject(I18nService);
  private readonly tabs = inject(TabService);
  private readonly router = inject(Router);

  protected readonly steps: RecruitStep[] = [
    {
      id: 'rci-step-recruit',
      labelKey: 'hrm.empinfo.RECRUITMENT_ORDER.Z',
      labelFallback: 'Quyết định nhận việc',
      url: '/hrm/recruitManage/viewRecruitList?OBJECT=0',
      titleKey: 'hrm.empinfo.RECRUITMENT_ORDER.Z',
      titleFallback: 'Quyết định nhận việc',
    },
    {
      id: 'rci-step-education',
      labelKey: 'hrm.empinfo.INPUT_EDUCATION_INFORMATION.Z',
      labelFallback: 'Nhập quá trình học tập',
      url: '/hrm/empinfo/viewEducationMatter',
      titleKey: 'hrm.recruitManage.Education_matters',
      titleFallback: 'Quá trình học tập',
    },
    {
      id: 'rci-step-family',
      labelKey: 'hrm.empinfo.INPUT_FAMILY_INFORMATTION.Z',
      labelFallback: 'Nhập thông tin gia đình',
      url: '/hrm/empinfo/viewFamily',
      titleKey: 'hrm.empinfo.FAMILY_MATTERS.Z',
      titleFallback: 'Thông tin gia đình',
    },
    {
      id: 'rci-step-experience',
      labelKey: 'hrm.empinfo.INPUT_EXPERIENCE_INFORMATION.Z',
      labelFallback: 'Nhập quá trình làm việc',
      url: '/hrm/empinfo/viewExperiencePoint',
      titleKey: 'hrm.recruitManage.Experience_issues',
      titleFallback: 'Quá trình làm việc',
    },
    {
      id: 'rci-step-new-emp',
      labelKey: 'hrm.empinfo.NEW_EMPLOYEE.Z',
      labelFallback: 'Tạo ra nhân viên mới',
      url: null,
      titleKey: 'hrm.empinfo.NEW_EMPLOYEE.Z',
      titleFallback: 'Tạo ra nhân viên mới',
    },
  ];

  async ngOnInit(): Promise<void> {
    await this.i18n.load();
  }

  openStep(step: RecruitStep): void {
    if (!step.url) return;
    const basePath = step.url.split('?')[0].replace(/^\//, '');
    const kind = this.hasRoute(this.router.config, basePath) ? 'route' : 'external';
    this.tabs.openTab(step.url, this.i18n.t(step.titleKey, step.titleFallback), kind);
  }

  /** Tìm route Angular theo path (duyệt cả children - các trang nằm dưới route shell). */
  private hasRoute(routes: Route[], path: string): boolean {
    return routes.some((r) => r.path === path || (!!r.children && this.hasRoute(r.children, path)));
  }
}
