export interface PaginationInput {
  page: number;
  pageSize: number;
}

export interface PageWindow {
  skip: number;
  take: number;
  page: number;
  pageSize: number;
}

const MAX_PAGE_SIZE = 100;

export function paginate(input: PaginationInput): PageWindow {
  if (!Number.isInteger(input.page) || input.page < 1) {
    throw new Error(`page must be a positive integer, got ${input.page}`);
  }
  if (!Number.isInteger(input.pageSize) || input.pageSize < 1 || input.pageSize > MAX_PAGE_SIZE) {
    throw new Error(`pageSize must be between 1 and ${MAX_PAGE_SIZE}, got ${input.pageSize}`);
  }
  return {
    skip: (input.page - 1) * input.pageSize,
    take: input.pageSize,
    page: input.page,
    pageSize: input.pageSize,
  };
}