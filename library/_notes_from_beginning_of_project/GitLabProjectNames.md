# GITLAB NAMES



You’re thinking about this **exactly the right way** — and yes, the way GitLab handles project connections has some specific logic worth understanding.



### **🔧 Let’s break your questions down:**



## **✅ 1.**Should changing DEV_PROJECT auto-update DEV_PROJECT_GITLAB_ID?**

Yes, that’s a smart default. Here’s a safe way to do it:

- Initially:

  DEV_PROJECT = ${PROJECT_NAME}-dev

  DEV_PROJECT_GITLAB_ID = ${DEV_PROJECT}

- But if the user changes DEV_PROJECT, then:

  → you should update DEV_PROJECT_GITLAB_ID **automatically to match** — **unless they already manually changed it.**

This way:

- 🟢 **You keep values in sync by default**
- 🟡 But if they manually edit DEV_PROJECT_GITLAB_ID, you respect their change

This is usually handled via a simple flag like userOverrodeGitlabID = true.



## **✅ 2.**Is PROJECT_NAME just a base?**

Yes. Use PROJECT_NAME as a **starting point**, but let DEV_PROJECT, STAGING_PROJECT, and PROD_PROJECT take over:

```
DEV_PROJECT = config.DEV_PROJECT || `${PROJECT_NAME}-dev`;
DEV_PROJECT_GITLAB_ID = config.DEV_PROJECT_GITLAB_ID || DEV_PROJECT;
```

Same for staging/prod.

## **✅ 3.** 

## **Should I use \*_GITLAB_ID for GitLab calls?**

Yes. For all GitLab API or .gitlab-ci.yml logic, the thing that really matters is the **actual project slug or ID** that GitLab uses — not the generic PROJECT_NAME.

Use:

- DEV_PROJECT_GITLAB_ID
- STAGING_PROJECT_GITLAB_ID
- PROD_PROJECT_GITLAB_ID

They can match the project name or slug in GitLab like:

```
my-group/dev-awesome-feature
```

This might be:

- The full **path-with-namespace** (my-group/project-name)
- Or just the **project ID number**, depending on what you’re doing (API or GitLab CI/CD variables)



## **🤖 4.**How does GitLab “relate” projects?**



Short answer: **GitLab doesn’t relate them unless you tell it to.** It doesn’t magically know -dev, -stage, -prod are connected.

What matters is:

- .gitlab-ci.yml includes jobs or deploys to other environments.

- You set **project relationships manually** through:

  

  - Git submodules
  - CI/CD pipelines with cross-project triggers
  - GitLab group/project structure

**You must manually tell GitLab:**

- “This is the staging pipeline”
- “This job deploys to production”
- “This pipeline triggers another project”



### **✅ TL;DR – Best Practices for You**

| **Concept**           | **Use**                                               | **Notes**                          |
| --------------------- | ----------------------------------------------------- | ---------------------------------- |
| PROJECT_NAME          | Just a base                                           | Use for default suggestions        |
| DEV_PROJECT           | Actual dev project name                               | Editable                           |
| DEV_PROJECT_GITLAB_ID | Used for GitLab API/CI                                | Always use this for GitLab actions |
| Auto-fill logic       | DEV_PROJECT_GITLAB_ID = DEV_PROJECT unless overridden | Makes life easier for user         |
| GitLab “relation”     | Manual via .gitlab-ci.yml                             | GitLab doesn’t auto-link by name   |

Want an example of how to sync the fields automatically with a userOverrodeGitlabID flag too?