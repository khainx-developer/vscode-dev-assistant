# Security policy

## Supported versions

Fixes are made on `main` and released as a new version of the extension. Only the latest published version is supported.

## Reporting a vulnerability

Do not open a public issue for a vulnerability.

Use GitHub's private reporting: on the repository page, open the **Security** tab and choose **Report a vulnerability**. If that option is not shown, open a public issue that says only that you have a security report and asks for a private way to send it. Put no details in it. The maintainer will reply there.

Please include what you found, how to reproduce it, the DevMate Kit and VS Code versions, and your OS. Do not include real tokens or other people's data.

This is a one-person project, so there is no guaranteed response time. Reports are read and answered as soon as the maintainer can.

## What is in scope

- Sign-in: the GitHub authentication, the Atlassian OAuth and loopback flow, and how tokens are stored (VS Code secret storage).
- Data sent to AI models: nothing may leave the editor before the user turns AI on and picks a model, and only the curated summary described in the [README](README.md#privacy) may be sent.
- The webviews: the strict content security policy and the messages between a webview and the extension host.
- The extension only reads GitHub and Jira data. Any path that lets it comment, approve, merge or change a ticket is a bug.

Problems in VS Code, GitHub, Atlassian or an AI model's behaviour belong with their vendors.
