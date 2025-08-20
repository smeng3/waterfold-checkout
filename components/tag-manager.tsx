"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Plus, Trash2, Edit2, Save, X, AlertCircle } from "lucide-react"
import { toast } from "@/components/ui/use-toast"
import type { InvoiceTag } from "@/lib/db"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Alert, AlertDescription } from "@/components/ui/alert"

const PRESET_COLORS = [
  "#3B82F6", // Blue
  "#F97316", // Orange
  "#10B981", // Green
  "#EF4444", // Red
  "#8B5CF6", // Purple
  "#F59E0B", // Amber
  "#EC4899", // Pink
  "#6B7280", // Gray
  "#14B8A6", // Teal
  "#84CC16", // Lime
]

export default function TagManager() {
  const [tags, setTags] = useState<InvoiceTag[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [newTagName, setNewTagName] = useState("")
  const [newTagColor, setNewTagColor] = useState(PRESET_COLORS[0])
  const [editingTag, setEditingTag] = useState<string | null>(null)
  const [editName, setEditName] = useState("")
  const [editColor, setEditColor] = useState("")
  const [deleteTagId, setDeleteTagId] = useState<string | null>(null)

  const fetchTags = async () => {
    try {
      setError(null)
      console.log("Fetching tags...")

      const response = await fetch("/api/admin/tags")
      const data = await response.json()

      console.log("Tags API response:", data)

      if (!response.ok) {
        throw new Error(data.error || `HTTP ${response.status}: Failed to fetch tags`)
      }

      setTags(data.tags || [])
      console.log(`Successfully loaded ${data.tags?.length || 0} tags`)
    } catch (error) {
      console.error("Error fetching tags:", error)
      const errorMessage = error instanceof Error ? error.message : "Failed to load tags"
      setError(errorMessage)
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchTags()
  }, [])

  const handleCreateTag = async () => {
    if (!newTagName.trim()) {
      toast({
        title: "Error",
        description: "Tag name is required",
        variant: "destructive",
      })
      return
    }

    try {
      console.log("Creating tag:", { name: newTagName.trim(), color: newTagColor })

      const response = await fetch("/api/admin/tags", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: newTagName.trim(),
          color: newTagColor,
          is_system: false,
        }),
      })

      const data = await response.json()
      console.log("Create tag response:", data)

      if (!response.ok) {
        throw new Error(data.error || `HTTP ${response.status}: Failed to create tag`)
      }

      setTags([...tags, data.tag])
      setNewTagName("")
      setNewTagColor(PRESET_COLORS[0])

      toast({
        title: "Success",
        description: "Tag created successfully",
      })
    } catch (error) {
      console.error("Error creating tag:", error)
      const errorMessage = error instanceof Error ? error.message : "Failed to create tag"
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      })
    }
  }

  const handleEditTag = (tag: InvoiceTag) => {
    setEditingTag(tag.id)
    setEditName(tag.name)
    setEditColor(tag.color)
  }

  const handleSaveEdit = async () => {
    if (!editName.trim() || !editingTag) return

    try {
      const response = await fetch(`/api/admin/tags/${editingTag}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: editName.trim(),
          color: editColor,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Failed to update tag")
      }

      setTags(tags.map((tag) => (tag.id === editingTag ? data.tag : tag)))
      setEditingTag(null)
      setEditName("")
      setEditColor("")

      toast({
        title: "Success",
        description: "Tag updated successfully",
      })
    } catch (error) {
      console.error("Error updating tag:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to update tag",
        variant: "destructive",
      })
    }
  }

  const handleDeleteTag = async () => {
    if (!deleteTagId) return

    try {
      const response = await fetch(`/api/admin/tags/${deleteTagId}`, {
        method: "DELETE",
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Failed to delete tag")
      }

      setTags(tags.filter((tag) => tag.id !== deleteTagId))
      setDeleteTagId(null)

      toast({
        title: "Success",
        description: "Tag deleted successfully",
      })
    } catch (error) {
      console.error("Error deleting tag:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to delete tag",
        variant: "destructive",
      })
    }
  }

  const cancelEdit = () => {
    setEditingTag(null)
    setEditName("")
    setEditColor("")
  }

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-6 text-center">
          <div className="animate-spin h-6 w-6 border-2 border-gray-300 border-t-blue-600 rounded-full mx-auto mb-2"></div>
          <p>Loading tags...</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Tag Management</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                {error}
                <Button variant="outline" size="sm" className="ml-2 bg-transparent" onClick={fetchTags}>
                  Retry
                </Button>
              </AlertDescription>
            </Alert>
          )}

          {/* Create New Tag */}
          <div className="space-y-4 p-4 border rounded-lg bg-gray-50">
            <h3 className="font-medium">Create New Tag</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="tagName">Tag Name</Label>
                <Input
                  id="tagName"
                  value={newTagName}
                  onChange={(e) => setNewTagName(e.target.value)}
                  placeholder="Enter tag name"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="tagColor">Color</Label>
                <div className="flex gap-2 flex-wrap">
                  {PRESET_COLORS.map((color) => (
                    <button
                      key={color}
                      type="button"
                      className={`w-8 h-8 rounded-full border-2 transition-all hover:scale-110 ${
                        newTagColor === color ? "border-gray-800 ring-2 ring-gray-400" : "border-gray-300"
                      }`}
                      style={{ backgroundColor: color }}
                      onClick={() => setNewTagColor(color)}
                      title={color}
                    />
                  ))}
                </div>
              </div>
              <div className="flex items-end">
                <Button onClick={handleCreateTag} className="w-full" disabled={!newTagName.trim()}>
                  <Plus className="mr-2 h-4 w-4" />
                  Create Tag
                </Button>
              </div>
            </div>
          </div>

          {/* Existing Tags */}
          <div className="space-y-4">
            <h3 className="font-medium">Existing Tags ({tags.length})</h3>
            {tags.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <p>No tags found. Create your first tag above.</p>
              </div>
            ) : (
              <div className="space-y-2">
                {tags.map((tag) => (
                  <div key={tag.id} className="flex items-center justify-between p-3 border rounded-lg">
                    {editingTag === tag.id ? (
                      <div className="flex items-center gap-4 flex-1">
                        <Input
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          className="max-w-xs"
                          placeholder="Tag name"
                        />
                        <div className="flex gap-2">
                          {PRESET_COLORS.map((color) => (
                            <button
                              key={color}
                              type="button"
                              className={`w-6 h-6 rounded-full border-2 transition-all hover:scale-110 ${
                                editColor === color ? "border-gray-800 ring-2 ring-gray-400" : "border-gray-300"
                              }`}
                              style={{ backgroundColor: color }}
                              onClick={() => setEditColor(color)}
                              title={color}
                            />
                          ))}
                        </div>
                        <div className="flex gap-2">
                          <Button size="sm" onClick={handleSaveEdit} disabled={!editName.trim()}>
                            <Save className="h-4 w-4" />
                          </Button>
                          <Button size="sm" variant="outline" onClick={cancelEdit}>
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="flex items-center gap-3">
                          <Badge style={{ backgroundColor: tag.color, color: "white" }}>{tag.name}</Badge>
                          {tag.is_system && <span className="text-xs text-gray-500">(System Tag)</span>}
                        </div>
                        <div className="flex gap-2">
                          <Button size="sm" variant="outline" onClick={() => handleEditTag(tag)}>
                            <Edit2 className="h-4 w-4" />
                          </Button>
                          {!tag.is_system && (
                            <Button size="sm" variant="outline" onClick={() => setDeleteTagId(tag.id)}>
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deleteTagId} onOpenChange={() => setDeleteTagId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Tag</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this tag? This action cannot be undone and will remove the tag from all
              invoices.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteTag} variant="destructive">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
