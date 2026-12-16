import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { IncidentQuery, PlatformApi } from '../../../data-access/platform-api';
import { IncidentPage } from '../../../data-access/contracts/dashboard';
import { IncidentListPage } from './incident-list';

describe('IncidentListPage', () => {
  const incidentPage: IncidentPage = {
    items: [{
      id: 'incident-1',
      application: 'checkout-api',
      environment: 'production',
      type: 'ERROR_SPIKE',
      status: 'OPEN',
      openedAt: '2026-12-16T10:00:00Z',
      eventCount: 3,
      summary: 'Elevated checkout latency',
    }],
    page: 0,
    size: 20,
    total: 45,
  };

  let latestQuery: (() => IncidentQuery | undefined) | undefined;
  let fixture!: ComponentFixture<IncidentListPage>;

  beforeEach(() => {
    const resource = {
      isLoading: () => false,
      error: () => undefined,
      hasValue: () => true,
      value: () => incidentPage,
      reload: vi.fn(),
    };
    latestQuery = undefined;
    TestBed.configureTestingModule({
      imports: [IncidentListPage],
      providers: [
        provideRouter([]),
        {
          provide: PlatformApi,
          useValue: {
            applications: () => ({ ...resource, value: () => ({ items: [{ id: 'app-1', name: 'checkout-api' }] }) }),
            incidentList: (query: () => IncidentQuery | undefined) => {
              latestQuery = query;
              return resource;
            },
          },
        },
      ],
    });
    fixture = TestBed.createComponent(IncidentListPage);
  });

  it('renders incident context and uses the selected filters', async () => {
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('.incident-row-title')?.textContent).toContain('Elevated checkout latency');
    expect(element.querySelector('.incident-app-name')?.textContent).toContain('checkout-api');

    const openButton = element.querySelector('.incident-status-options button:nth-child(2)') as HTMLButtonElement;
    openButton.click();
    await fixture.whenStable();

    const applicationSelect = element.querySelector('.incident-application-filter select') as HTMLSelectElement;
    applicationSelect.value = 'checkout-api';
    applicationSelect.dispatchEvent(new Event('change'));
    await fixture.whenStable();

    expect(latestQuery?.()).toEqual({ status: 'OPEN', application: 'checkout-api', page: 0, size: 20 });

    (element.querySelector('.incident-clear-filters') as HTMLButtonElement).click();
    await fixture.whenStable();
    expect(latestQuery?.()).toEqual({ status: '', application: '', page: 0, size: 20 });
  });

  it('advances pages and clamps pagination to the available range', async () => {
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    (element.querySelector('.incident-pagination button:last-child') as HTMLButtonElement).click();
    await fixture.whenStable();
    expect(latestQuery?.()?.page).toBe(1);
    expect(element.querySelector('.incident-pagination')?.textContent).toContain('Page 2 of 3');
  });
});
