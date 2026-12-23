import { of, Subject, throwError } from 'rxjs';
import { ReturnComponent } from './return';
import { ReturnRequestDTO, ReturnService, StandardResponse } from '../../services/return.service';
import { ToastService } from '../../services/toast.service';

describe('Return retry references', () => {
  const sale = { orderId: 12, itemId: 2, itemType: 'ACCESSORY', returnedQuantity: 1, returnReason: 'Cracked' };
  const success = { code: 200, message: 'Success', data: 'Refund recorded' };
  const key = 'megaSupply.pendingReturn.v1';
  let sent: ReturnRequestDTO[];
  let api: Pick<ReturnService, 'processReturn'>;
  let priorRole: string | null;

  function form() {
    const page = new ReturnComponent(api as ReturnService, {
      showSuccess: vi.fn(), showError: vi.fn(), showWarning: vi.fn(),
    } as unknown as ToastService);
    page.ngOnInit();
    if (!page.pending) page.returnRequest = { ...sale };
    return page;
  }

  beforeEach(() => {
    priorRole = localStorage.getItem('userRole');
    localStorage.setItem('userRole', 'ADMIN');
    sessionStorage.removeItem(key);
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    sent = [];
    api = { processReturn: payload => { sent.push(payload); return of(success); } };
  });

  afterEach(() => {
    sessionStorage.removeItem(key);
    if (priorRole === null) localStorage.removeItem('userRole');
    else localStorage.setItem('userRole', priorRole);
    vi.restoreAllMocks();
  });

  it('blocks another submission and clear while a refund is in flight', () => {
    const response = new Subject<StandardResponse>();
    api.processReturn = payload => { sent.push(payload); return response; };
    const page = form();
    page.processReturn();
    page.resetForm();
    page.processReturn();
    expect(sent.length).toBe(1);
    response.next(success);
    expect(page.pending).toBe(false);
    expect(page.receipt).toContain('Refund recorded');
  });

  it('keeps the same key through an uncertain response and a reload', () => {
    api.processReturn = payload => { sent.push(payload); return throwError(() => ({ status: 0 })); };
    form().processReturn();
    expect(sent[0].clientReturnId?.length).toBe(32);
    expect(sessionStorage.getItem(key)?.includes(sale.returnReason)).toBe(false);
    const retry = form();
    expect(retry.pending).toBe(true);
    retry.returnRequest.returnReason = sale.returnReason;
    retry.processReturn();
    expect(sent[1]).toEqual(sent[0]);
  });

  it('assigns a fresh reference to the next confirmed return after success', () => {
    form().processReturn();
    expect(sessionStorage.getItem(key)).toBe(null);
    form().processReturn();
    expect(sent.length).toBe(2);
    expect(sent[1].clientReturnId).not.toBe(sent[0].clientReturnId);
  });

  it('keeps a newer pending reference if a previous page receives a late response', () => {
    const delayed = new Subject<StandardResponse>();
    api.processReturn = payload => { sent.push(payload); return delayed; };
    form().processReturn();
    const resumed = form();
    resumed.resetForm();
    api.processReturn = payload => { sent.push(payload); return throwError(() => ({ status: 0 })); };
    form().processReturn();
    delayed.next(success);
    expect(form().returnRequest.clientReturnId).toBe(sent[1].clientReturnId);
  });

  it('does not submit invalid quantities or cancelled refunds', () => {
    const page = form();
    page.returnRequest.returnedQuantity = 0.5;
    page.processReturn();
    page.returnRequest.returnedQuantity = 1;
    vi.spyOn(window, 'confirm').mockReturnValue(false);
    page.processReturn();
    expect(sent.length).toBe(0);
    expect(sessionStorage.getItem(key)).toBe(null);
  });
});
