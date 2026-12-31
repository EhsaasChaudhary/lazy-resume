# Section catalog

Use this catalog with `/add-section`. It describes common resume sections, where they usually go, what to collect from the user, and the HTML shape to use. The snippets below match the default `classic-burgundy` design; see [Template adaptation](#template-adaptation) when the active design uses different classes.

**Content rule:** every fact — name, date, issuer, metric, link, claim — comes from the user. Never invent or "improve" content to fill a section. If a field is missing, ask.

**Page cost:** compact sections usually add a few lines. Entry-based sections cost more and can push a one-page resume onto a second page. Adding any section raises the budget to at least 2 pages, so the resume may legitimately grow.

## Placement guide

| Section | Recommended placement | Pattern | Page cost |
| --- | --- | --- | --- |
| Certifications | After Education or Technical Skills | Compact entry list | Low–medium |
| Awards & Honors | After Education or Work Experience | Compact entry list | Low–medium |
| Publications | After Projects or Education | Compact entry list | Medium |
| Patents | After Publications | Compact entry list | Medium |
| Volunteer Experience | After Work Experience | Entry list with bullets | Medium–high |
| Leadership & Activities | After Work Experience or Education | Entry list with bullets | Medium–high |
| Open Source | After Projects | Entry list with bullets | Medium–high |
| Speaking & Presentations | After Publications or Projects | Compact entry list | Medium |
| Professional Development | After Education or Certifications | Compact list | Low |
| Languages | Near Technical Skills or at the end | Labeled list | Low |
| Interests | At the end | Simple list | Low |
| Coursework | Under or after Education | Simple list | Low–medium |

---

## Certifications

**When to use:** The user holds professional certifications relevant to the target role.

**Placement:** After Education or Technical Skills. Keep it near other credentials.

**Fields:** Certification name, issuer, year or date issued, optional credential ID or link.

**Content shape:** Compact entry list; one entry per certification, no bullets.

**Page cost:** Low to medium — roughly one line per certification.

## Awards & Honors

**When to use:** The user has awards, scholarships, honors, or notable recognition worth showing.

**Placement:** After Education or Work Experience, whichever is more relevant.

**Fields:** Award name, issuer or organization, year, optional short context such as "top 5 of 200".

**Content shape:** Compact entry list; one entry per award, no bullets.

**Page cost:** Low to medium.

## Publications

**When to use:** The user has papers, articles, book chapters, or peer-reviewed work.

**Placement:** After Projects or Education. Research-heavy roles may place it earlier.

**Fields:** Title, authors (including the user's position if relevant), venue or journal, year, DOI or link.

**Content shape:** Compact entry list; one entry per publication, no bullets.

**Page cost:** Medium — a citation usually wraps to two lines.

## Patents

**When to use:** The user has filed or been granted patents.

**Placement:** After Publications, or after Projects if there are no publications.

**Fields:** Patent title, inventors, patent or application number, status (filed, pending, granted), year, optional link.

**Content shape:** Compact entry list; one entry per patent, no bullets.

**Page cost:** Medium.

## Volunteer Experience

**When to use:** The user has relevant volunteering, community work, or unpaid experience that supports the target role.

**Placement:** After Work Experience.

**Fields:** Role, organization, location, dates, and specific contributions or outcomes.

**Content shape:** Entry list with bullets; mirror the Work Experience markup.

**Page cost:** Medium to high — each entry with bullets takes several lines.

## Leadership & Activities

**When to use:** The user led clubs, teams, committees, or student organizations, especially early in a career.

**Placement:** After Work Experience or Education.

**Fields:** Role, organization, dates, and concrete responsibilities or results.

**Content shape:** Entry list with bullets.

**Page cost:** Medium to high.

## Open Source

**When to use:** The user contributes to open-source projects or maintains a project worth showing.

**Placement:** After Projects.

**Fields:** Project or repository, role (maintainer, contributor), dates, what they built or changed, link, and any measurable impact.

**Content shape:** Entry list with bullets.

**Page cost:** Medium to high.

## Speaking & Presentations

**When to use:** The user has talks, conference sessions, workshops, or podcasts relevant to the role.

**Placement:** After Publications or Projects.

**Fields:** Talk title, event or venue, date, optional location and link.

**Content shape:** Compact entry list; no bullets.

**Page cost:** Medium.

## Professional Development

**When to use:** The user completed courses, bootcamps, or training that are not formal certifications.

**Placement:** After Education or Certifications.

**Fields:** Program or course name, provider, year, optional focus area.

**Content shape:** Compact list; one item per program.

**Page cost:** Low.

## Languages

**When to use:** The user speaks additional languages relevant to the role or location.

**Placement:** Near Technical Skills or at the end.

**Fields:** Language and proficiency level (for example, native, professional, conversational).

**Content shape:** Labeled list using the skills pattern. If there are few items, a single labeled line is enough.

**Page cost:** Low.

## Interests

**When to use:** The user wants to show personality or interests that connect to the role. Keep it optional and short.

**Placement:** At the end.

**Fields:** Interests the user chooses to share.

**Content shape:** Simple list or a single sentence.

**Page cost:** Low.

## Coursework

**When to use:** The user is early-career or a student and relevant coursework strengthens the resume.

**Placement:** Under or after Education.

**Fields:** Course names, optionally grouped by topic.

**Content shape:** Simple list, or a labeled list when grouped.

**Page cost:** Low to medium.

---

## Reusable content patterns

### Paragraph

For profile-like sections. One or two sentences.

```html
<section class="section">
  <h2>Section Name</h2>
  <p class="summary">One or two sentences.</p>
</section>
```

### Simple list

For short items such as coursework or interests.

```html
<section class="section">
  <h2>Section Name</h2>
  <ul class="bullets">
    <li>Item</li>
  </ul>
</section>
```

### Labeled list

For languages or grouped items.

```html
<section class="section">
  <h2>Section Name</h2>
  <ul class="bullets skills">
    <li><span class="skill-label">Label:</span> Details</li>
  </ul>
</section>
```

### Compact entry list

For certifications, awards, publications, patents, and talks. No bullets.

```html
<section class="section">
  <h2>Section Name</h2>
  <article class="entry">
    <div class="entry-head">
      <h3 class="entry-title">Title</h3>
      <span class="entry-dates">Date</span>
    </div>
    <p class="entry-sub">Issuer / Venue / Organization</p>
  </article>
</section>
```

### Entry list with bullets

For volunteer work, leadership, and open source.

```html
<section class="section">
  <h2>Section Name</h2>
  <article class="entry">
    <div class="entry-head">
      <h3 class="entry-title">Role or Project</h3>
      <span class="entry-dates">Dates</span>
    </div>
    <p class="entry-sub">Organization / Location</p>
    <ul class="bullets">
      <li>User-supplied detail.</li>
    </ul>
  </article>
</section>
```

## Template adaptation

The snippets above match the default `classic-burgundy` design. When a rebuilt template uses different class names or markup:

- Inspect the nearest existing section and mirror its structure and classes.
- Keep section headings as `<h2>`; verification and the page-break rules depend on it.
- Keep entry titles as `<h3>`.
- Preserve the design's spacing, rules, and typography by reusing its existing classes rather than adding new styles.
- The catalog guides content shape and placement; it is not a blind copy-paste source.
