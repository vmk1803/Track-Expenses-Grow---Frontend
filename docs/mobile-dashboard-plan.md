# Mobile budget dashboard

## Where it renders

`expenses-screen.tsx` keeps all the data and actions, and picks the design by screen width:

```tsx
const isMobile = useScreenStore(selectIsMobileScreen); // below 1024px

{isMobile ? <ExpensesDashboardMobile {...dataAndActions} /> : /* today's desktop design */}
```

```
/expenses page
└── expenses-screen.tsx
    ├── Smart Add bar, forms, pop-ups      both designs
    ├── desktop design                     1024px and wider, unchanged
    └── ExpensesDashboardMobile            below 1024px
        ├── month arrows
        ├── ProgressRing (big)
        ├── BudgetRow, one per category
        │   └── ProgressRing (small)
        ├── ExpenseRow, one per expense
        └── Pagination
```

`ExpensesDashboardMobile` only displays. It gets the data as props and calls back for every action (change month, refresh, add, edit, delete).

## Reused as they are

| Component | Used for |
|---|---|
| `SmartAddSection` | The "Spent something?" bar |
| `ExpenseFormModal` | Add and edit form |
| `ConfirmDeleteModal`, `ErrorPopup` | Delete and error pop-ups |
| `Pagination` | Long expense lists |
| `Header`, `PageContainer` | Top bar, bottom bar and page spacing |

## New

| Component | Location | What it does | Reusable |
|---|---|---|---|
| `ProgressRing` | `src/components/ui/` | Animated circle with any text inside. Props: `percent`, `size`, `thickness`, `tone` | On any page |
| `BudgetRow` | `src/features/expenses/components/` | Small ring, category name and amount left. Props: `name`, `spent`, `limit` | For every category |
| `ExpenseRow` | `src/features/expenses/components/` | Name, category and amount. Tap to show Edit and Delete | For every expense |
| `ExpensesDashboardMobile` | `src/features/expenses/components/` | Puts the parts above together | Expenses page only |

## Build order

- [x] 1. `ProgressRing`
- [x] 2. `BudgetRow`
- [x] 3. `ExpenseRow`
- [x] 4. `ExpensesDashboardMobile`, connected in `expenses-screen.tsx`
- [x] 5. Animations
- [x] 6. Check both themes and both widths
- [x] 7. Check on the phone
- [x] 8. Load the last 12 months, so the month arrows have older months to show
