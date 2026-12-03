import { Link } from "react-router"

import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { TOOLS } from "@/tools/registry"

export function HomePage() {
  return (
    <>
      <h1 className="text-2xl font-bold tracking-tight">Tools</h1>
      <ul className="grid gap-4 sm:grid-cols-2">
        {TOOLS.map(({ path, name, description, icon: Icon }) => (
          <li key={path}>
            <Link
              to={`/${path}`}
              className="block h-full rounded-xl outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              <Card className="h-full transition-colors hover:bg-accent">
                <CardHeader>
                  <Icon className="mb-2 size-6" />
                  <CardTitle>{name}</CardTitle>
                  <CardDescription>{description}</CardDescription>
                </CardHeader>
              </Card>
            </Link>
          </li>
        ))}
      </ul>
    </>
  )
}
