import { TestBed } from '@angular/core/testing';

import { UnreadCount } from './unread-count';

describe('UnreadCount', () => {
  let service: UnreadCount;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(UnreadCount);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
